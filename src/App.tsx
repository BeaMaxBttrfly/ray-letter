import { useState, type CSSProperties } from 'react';
import photo1 from './assets/photo_1.JPEG?url';
import photo2 from './assets/photo_2.jpg?url';
import photo3 from './assets/photo_3.jpg?url';
import photo4 from './assets/photo_4.PNG?url';
import photo5 from './assets/photo_5.JPEG?url';
import photo6 from './assets/photo_6.jpg?url';
import photo7 from './assets/photo_7.JPEG?url';
import photo8 from './assets/photo_8.JPEG?url';
import SecretPage from './SecretPage.tsx';
import './App.scss';

type MemoryStyle = CSSProperties & {
  '--x': string;
  '--y': string;
  '--tilt': string;
  '--delay': string;
  '--hue': string;
};

const memories = [
  {
    src: photo1,
    caption: 'Our first photo',
    x: 20,
    y: 32,
    tilt: -9,
    hue: 0,
  },
  {
    src: photo2,
    caption: 'First time at the Meadows',
    x: 40,
    y: 35,
    tilt: -3,
    hue: 0,
  },
  {
    src: photo3,
    caption: 'Cuties at Leatherdykes',
    x: 60,
    y: 35,
    tilt: 3,
    hue: 0,
  },
  {
    src: photo4,
    caption: 'Photobooth Adventure',
    x: 80,
    y: 32,
    tilt: 9,
    hue: 0,
  },
  {
    src: photo5,
    caption: 'A Day out at the Museum',
    x: 20,
    y: 59,
    tilt: -7,
    hue: 0,
  },
  {
    src: photo6,
    caption: 'Clubbing Cuties',
    x: 40,
    y: 62,
    tilt: -2,
    hue: 0,
  },
  {
    src: photo7,
    caption: 'My Favourite Photo',
    x: 60,
    y: 62,
    tilt: 2,
    hue: 0,
  },
  {
    src: photo8,
    caption: 'The Calm before the Ferris Wheel',
    x: 80,
    y: 59,
    tilt: 7,
    hue: 0,
  },
];

function App() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <main className='letter-page'>
      <div className='page-note' aria-hidden='true'>
        JUST FOR YOU RAY
      </div>

      <section
        className={`letter-scene${isOpen ? ' is-open' : ''}`}
        aria-label='A New Year letter for you'
      >
        <div className='greeting' id='new-year-greeting' aria-live='polite'>
          {isOpen && (
            <>
              <p className='greeting-eyebrow'>
                YOU ARE, I THINK, AN EVENING STAR, THE FAIREST OF ALL THE STARS.
              </p>
              <h1>
                Happy New Year! <span>I 💖 you</span>
              </h1>
              <div className='greeting-sparkle' aria-hidden='true'>
                ✧
              </div>
            </>
          )}
        </div>

        <div
          className='memories'
          aria-label='Our memories'
          aria-hidden={!isOpen}
        >
          {memories.map((memory, index) => {
            const style: MemoryStyle = {
              '--x': `${memory.x}%`,
              '--y': `${memory.y}%`,
              '--tilt': `${memory.tilt}deg`,
              '--delay': `${450 + index * 100}ms`,
              '--hue': `${memory.hue}deg`,
            };

            return (
              <figure className='memory' key={memory.caption} style={style}>
                <img
                  src={memory.src}
                  alt={`Placeholder for ${memory.caption.toLowerCase()}`}
                />
                <figcaption>{memory.caption}</figcaption>
              </figure>
            );
          })}
        </div>

        <div className='envelope-position'>
          <div className='envelope-intro'>
            <button
              className='envelope'
              type='button'
              aria-label='Open your envelope'
              aria-expanded={isOpen}
              aria-controls='new-year-greeting'
              onClick={() => setIsOpen(true)}
            >
              <span className='envelope-back' aria-hidden='true' />
              <span className='envelope-flap' aria-hidden='true' />
              <span className='envelope-left' aria-hidden='true' />
              <span className='envelope-right' aria-hidden='true' />
              <span className='envelope-front' aria-hidden='true' />
              <span className='envelope-seal' aria-hidden='true'>
                ♥
              </span>
            </button>
          </div>
          <span className='envelope-shadow' aria-hidden='true' />
        </div>

        <p className='open-hint'>
          {isOpen
            ? "With love from your lil' fruit bat"
            : "A lil' surprise is waiting inside"}
          {!isOpen && <span>click to open</span>}
        </p>
      </section>

      {isOpen && <SecretPage />}

      <footer className='page-footer'>
        <span aria-hidden='true'>♡</span>
      </footer>
    </main>
  );
}

export default App;
