import { useEffect, useRef, useState } from "react";

const POSTER = "/video/collabskool-film-poster.jpg";

/** 4K for big/retina screens on a normal connection, 1080p otherwise. */
function pickSource() {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
  const slow = nav.connection?.saveData || /2g|3g/.test(nav.connection?.effectiveType ?? "");
  const px = window.screen.width * (window.devicePixelRatio || 1);
  return !slow && px >= 2560 ? "/video/collabskool-film-2160.mp4" : "/video/collabskool-film-1080.mp4";
}

export function FilmSection() {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string>();
  const [muted, setMuted] = useState(true);
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Load only when the section gets near the viewport; play while visible, pause when not.
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true; // React does not always reflect `muted` as an attribute; autoplay needs it
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSrc((s) => s ?? pickSource());
          if (!reduced) v.play().catch(() => {});
        } else {
          v.pause();
        }
      },
      { rootMargin: "200px 0px", threshold: 0.25 },
    );
    io.observe(v);
    return () => {
      io.disconnect();
    };
  }, [reduced]);

  useEffect(() => {
    const v = ref.current;
    if (v && src && !reduced) v.play().catch(() => {});
  }, [src, reduced]);

  const toggleSound = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    if (!v.muted) {
      v.currentTime = 0;
      v.play().catch(() => {});
    }
    setMuted(v.muted);
  };

  return (
    <section className="film dark" aria-labelledby="film-title">
      <div className="wrap">
        <div className="film-head reveal">
          <p className="label">The whole app in 24 seconds</p>
          <h2 id="film-title" className="h2">
            Signup to paid. <span className="accent-text">One line.</span>
          </h2>
        </div>
        <div className="film-frame reveal">
          <video
            ref={ref}
            src={src}
            poster={POSTER}
            muted
            loop
            playsInline
            preload="none"
            controls={reduced}
            aria-label="CollabSkool film: pick a role, verify your mobile, connect Instagram, get a brand campaign, get the shoot booked and get paid."
          />
          {!reduced && (
            <button type="button" className="film-sound" onClick={toggleSound} aria-pressed={!muted}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
                {muted ? (
                  <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2" />
                ) : (
                  <path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" stroke="currentColor" strokeWidth="2" fill="none" />
                )}
              </svg>
              {muted ? "Sound on" : "Sound off"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
