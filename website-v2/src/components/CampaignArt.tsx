import { useRef, useState } from "react";

// Editorial artwork only. Account cards are rendered exclusively by Showcase.
const slides = [
  { image: "fashion", title: "Fashion reels" },
  { image: "beauty", title: "Beauty campaigns" },
  { image: "film", title: "Video production" },
];

export function CampaignArt() {
  const [current, select] = useState(0);
  const touch = useRef(0);
  const move = (step: number) => select(i => (i + step + slides.length) % slides.length);
  return (
    <div className="deck" role="group" aria-label="Campaign photography">
      <div className="deck-art"
        onTouchStart={e => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={e => {
          const dx = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(dx) > 45) move(dx < 0 ? 1 : -1);
        }}>
        <svg className="scribble burst" viewBox="0 0 80 76" aria-hidden="true">
          <path d="M9 43Q25 45 42 57M22 13Q35 24 48 44M57 5L59 33" />
        </svg>
        <svg className="scribble stars" viewBox="0 0 92 94" aria-hidden="true">
          <path d="M34 16C35 39 39 51 62 53C43 56 37 64 36 86C31 64 28 58 7 56C26 52 31 41 34 16Z M73 5Q73 22 87 23Q75 25 71 40Q70 26 57 23Q69 21 73 5Z" />
        </svg>
        {slides.map((item, i) => {
          const position = ["front", "right", "left"][(i - current + slides.length) % slides.length];
          return (
            <div key={item.image} className={`portrait ${position}`} aria-hidden={i !== current}>
              <img src={`/editorial/${item.image}.webp`} loading="lazy" decoding="async" alt="" width="582" height="878" draggable={false} />
              <span className="portrait-info"><strong>{item.title}</strong></span>
            </div>
          );
        })}
      </div>
      <div className="deck-controls">
        <button aria-label="Previous campaign image" onClick={() => move(-1)}><Chevron /></button>
        <div className="dots" aria-hidden="true">
          {slides.map((item,i) => <span key={item.image} className={i === current ? "active" : ""} />)}
        </div>
        <button aria-label="Next campaign image" onClick={() => move(1)}><Chevron /></button>
        <span className="sr-only" aria-live="polite">{slides[current].title}</span>
      </div>
    </div>
  );
}

function Chevron() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" fill="none">
    <path d="M4 12h16m-7-7 7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}
