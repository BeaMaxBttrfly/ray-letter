import { useState, type CSSProperties } from 'react';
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
    src: 'src/assets/photo_1.JPEG',
    caption: 'Our first photo',
    x: 20,
    y: 32,
    tilt: -9,
    hue: 0,
  },
  {
    src: 'src/assets/photo_2.jpg',
    caption: 'First time at the Meadows',
    x: 40,
    y: 35,
    tilt: -3,
    hue: 0,
  },
  {
    src: 'src/assets/photo_3.jpg',
    caption: 'Cuties at Leatherdykes',
    x: 60,
    y: 35,
    tilt: 3,
    hue: 0,
  },
  {
    src: 'src/assets/photo_4.png',
    caption: 'Photobooth Adventure',
    x: 80,
    y: 32,
    tilt: 9,
    hue: 0,
  },
  {
    src: 'src/assets/photo_5.JPEG',
    caption: 'A Day out at the Museum',
    x: 20,
    y: 59,
    tilt: -7,
    hue: 0,
  },
  {
    src: 'src/assets/photo_6.jpg',
    caption: 'Clubbing Cuties',
    x: 40,
    y: 62,
    tilt: -2,
    hue: 0,
  },
  {
    src: 'src/assets/photo_7.JPEG',
    caption: 'My Favourite Photo',
    x: 60,
    y: 62,
    tilt: 2,
    hue: 0,
  },
  {
    src: 'src/assets/photo_8.JPEG',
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

      <footer className='page-footer'>
        <span aria-hidden='true'>♡</span>
      </footer>
    </main>
  );
}

export default App;
