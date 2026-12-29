import { useRef, useState, type SubmitEvent } from 'react';
import './SecretPage.scss';

const API = '/api/unlock';
const WRONG = 'Not quite, try again.';
const TOO_MANY = 'Too many tries. Wait a minute and try again.';
const FAILED = 'Something went wrong. Please try again.';
const EMPTY = 'There are no photos here yet.';

const showModal = (dialog: HTMLDialogElement | null) => {
  if (dialog && !dialog.open) dialog.showModal();
};

function SecretPage() {
  const [view, setView] = useState<'letter' | 'question' | 'gallery'>('letter');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [message, setMessage] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const checking = useRef(false);

  async function openQuestion() {
    setView('question');
    setMessage('');
    if (question) return;

    try {
      const response = await fetch(API);
      const body = await response.json();
      if (!response.ok || typeof body.question !== 'string') throw new Error();
      setQuestion(body.question);
    } catch {
      setMessage(FAILED);
    }
  }

  async function unlock(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checking.current) return;
    checking.current = true;
    setIsChecking(true);
    setMessage('');

    try {
      const response = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer }),
      });
      // The firewall's rate limit reply is not JSON, so check it first.
      if (response.status === 429) return setMessage(TOO_MANY);
      if (response.status === 401) return setMessage(WRONG);
      const body = await response.json();
      if (!response.ok || !Array.isArray(body.photos)) return setMessage(FAILED);
      if (!body.photos.length) return setMessage(EMPTY);
      setPhotos(body.photos);
      setAnswer('');
      // Stay on the letter if the question was closed while waiting.
      setView((current) => (current === 'question' ? 'gallery' : current));
    } catch {
      setMessage(FAILED);
    } finally {
      checking.current = false;
      setIsChecking(false);
    }
  }

  return (
    <>
      <button className='secret-link' type='button' onClick={openQuestion}>
        A secret, just for Ray
      </button>

      {view === 'question' && (
        <dialog
          className='secret-question'
          ref={showModal}
          aria-labelledby='secret-question-title'
          onClose={() => setView('letter')}
        >
          <h2 id='secret-question-title'>{question || 'One moment...'}</h2>
          <form onSubmit={unlock}>
            <label htmlFor='secret-answer'>Your answer</label>
            <input
              id='secret-answer'
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              maxLength={200}
              autoComplete='off'
              autoFocus
              required
            />
            <button type='submit' disabled={!question || isChecking}>
              Unlock
            </button>
          </form>
          <p role='alert'>{message}</p>
          <form method='dialog'>
            <button className='secret-close'>Close</button>
          </form>
        </dialog>
      )}

      {view === 'gallery' && (
        <dialog
          className='secret-gallery'
          ref={showModal}
          aria-label='Photos for Ray'
          onClose={() => setView('letter')}
        >
          <form method='dialog'>
            <button className='secret-close'>Back to the letter</button>
          </form>
          <div className='secret-photos'>
            {photos.map((src, index) => (
              <img key={src} src={src} alt={`Photo ${index + 1} for Ray`} />
            ))}
          </div>
        </dialog>
      )}
    </>
  );
}

export default SecretPage;
