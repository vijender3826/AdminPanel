import { useEffect, useRef, useState } from "react";
import { isUnlocked, playFlight, stopBells, unlock } from "./bells";
import { startSnowCaps } from "./snowCaps";
import { Snowfall } from "./Snowfall";
import "./christmas.css";

const FLIGHT = 15, FIRST = 1.6, PAUSE = 28; // seconds
const KEY = "cs-xmas";

function saved(): { snow?: boolean; bells?: boolean } {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
}

/** The Christmas layer: snow, ice stars, Santa's sleigh, bells, and snow on headings. Loaded only in season. */
export default function Christmas() {
  const [snow, setSnow] = useState(() => saved().snow ?? !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [bells, setBells] = useState(() => saved().bells ?? true);
  const [flying, setFlying] = useState(0); // number of the current flight, 0 between flights
  const sleigh = useRef<HTMLDivElement>(null);
  const landing = useRef(0);
  const wantBells = useRef(bells);
  wantBells.current = bells;

  useEffect(startSnowCaps, []);

  // One flight, a pause, the next flight.
  useEffect(() => {
    if (!snow) return;
    let timer = 0, count = 0;
    const later = (s: number) => { timer = window.setTimeout(take, s * 1000); };
    const take = () => {
      if (document.hidden || document.querySelector("dialog[open]")) return later(5);
      landing.current = performance.now() + FLIGHT * 1000;
      setFlying(++count);
      if (wantBells.current) playFlight(FLIGHT);
      timer = window.setTimeout(() => { setFlying(0); later(PAUSE); }, FLIGHT * 1000);
    };
    later(FIRST);
    return () => { clearTimeout(timer); setFlying(0); landing.current = 0; stopBells(); };
  }, [snow]);

  // Sound may start only after the visitor's first click, tap or key press.
  useEffect(() => {
    if (!bells) return stopBells();
    const ring = () => {
      const left = (landing.current - performance.now()) / 1000;
      playFlight(left > 1 ? left : 4);
    };
    const events = ["click", "keydown"] as const;
    const off = () => events.forEach(e => removeEventListener(e, first, true));
    const first = (e: Event) => {
      if (e.target instanceof Element && e.target.closest(".xmas-controls")) return; // the button does it itself
      off();
      unlock().then(() => { if (wantBells.current && !document.querySelector("dialog[open]")) ring(); }, () => {});
    };
    if (isUnlocked()) ring();
    else events.forEach(e => addEventListener(e, first, true));
    // Never play over the product film or in a hidden tab.
    const quiet = (e: Event) => { if (document.hidden || (e.target instanceof HTMLVideoElement && !e.target.muted)) stopBells(); };
    document.addEventListener("play", quiet, true);
    document.addEventListener("visibilitychange", quiet);
    return () => { off(); document.removeEventListener("play", quiet, true); document.removeEventListener("visibilitychange", quiet); };
  }, [bells]);

  const keep = (next: { snow: boolean; bells: boolean }) => {
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
  };
  const toggleBells = async () => {
    const next = !bells;
    if (next) await unlock().catch(() => {});
    setBells(next); keep({ snow, bells: next });
  };
  const toggleSnow = () => { setSnow(!snow); keep({ snow: !snow, bells }); };

  return (
    <>
      {snow && <Snowfall sleigh={sleigh} />}
      {!!flying && (
        <div className="sky" key={flying} aria-hidden="true"><div className="santa" style={{ animationDuration: `${FLIGHT}s` }}>
          <div className="santa-path" style={{ animationDuration: `${FLIGHT}s` }}>
            <svg className="reins" viewBox="0 0 700 220"><path d="M157 131Q240 136 316 94L367 89Q410 106 446 94L497 89Q530 106 556 103" /></svg>
            <i className="deer far" style={{ left: "27em" }} /><i className="deer far" style={{ left: "40em", animationDelay: "-.21s" }} />
            <i className="deer" style={{ left: "24em" }} /><i className="deer" style={{ left: "37em", animationDelay: "-.3s" }} />
            <i className="deer rudolph" style={{ left: "51em" }} />
            <svg className="reins" viewBox="0 0 700 220"><path d="M157 133Q220 144 283 118L339 112Q376 130 413 118L469 112Q512 124 553 106L609 100" /></svg>
            <div className="sleigh" ref={sleigh}><img src="/christmas/sleigh.webp" alt="" width={925} height={760} /></div>
          </div>
        </div></div>
      )}
      <div className="xmas-controls" role="group" aria-label="Christmas effects">
        <button type="button" aria-pressed={bells} aria-label="Bell sound" title={bells ? "Turn bells off" : "Turn bells on"} onClick={toggleBells}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a5.6 5.6 0 0 0-5.6 5.6c0 4.6-1.9 6-1.9 7.4h15c0-1.4-1.9-2.8-1.9-7.4A5.6 5.6 0 0 0 12 3ZM9.8 19a2.3 2.3 0 0 0 4.4 0" /></svg>
        </button>
        <button type="button" aria-pressed={snow} aria-label="Snow and Santa" title={snow ? "Turn snow off" : "Turn snow on"} onClick={toggleSnow}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.5 4 12 6.4 14.5 4M9.5 20l2.5-2.4 2.5 2.4M3.6 10.6 7 9.7l-.9-3.4M20.4 13.4l-3.4.9.9 3.4M3.6 13.4l3.4.9-.9 3.4M20.4 10.6 17 9.7l.9-3.4" /></svg>
        </button>
      </div>
    </>
  );
}
