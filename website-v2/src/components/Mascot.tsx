import { useEffect, useRef } from "react";
import { XMAS } from "../christmas/season";
import { useClientValue } from "./useClientValue";

// The Christmas set is the same poses with a Santa hat and settled snow.
const useDir = () => useClientValue(XMAS ? "/mascot/christmas" : "/mascot", "/mascot");

// Pixel sizes of public/mascot/<pose>.webp. The renders are transparent and shared by both themes.
const SIZES = {
  wave: [512, 760], point: [560, 760], phone: [480, 760], camera: [464, 760], megaphone: [560, 760],
  envelope: [464, 760], thumbs: [480, 760], laptop: [542, 760], sleep: [542, 760], peek: [604, 700],
} as const;
export type Pose = keyof typeof SIZES;

/** The CollabSkool rabbit. Decorative: the text next to it always carries the meaning. */
export function Mascot({ pose, className = "", eager = false }: { pose: Pose; className?: string; eager?: boolean }) {
  const [width, height] = SIZES[pose], dir = useDir();
  return (
    <span className={`mascot mascot-${pose} ${className}`} aria-hidden="true">
      <img src={`${dir}/${pose}.webp`} alt="" width={width} height={height}
        loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} />
    </span>
  );
}

const FRAMES = 13;

/** The rabbit turning its head towards the pointer. One sheet of 13 frames, left to right. */
export function LookingMascot({ className = "" }: { className?: string }) {
  const box = useRef<HTMLElement>(null), dir = useDir();
  useEffect(() => {
    const el = box.current!;
    if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const middle = (FRAMES - 1) / 2;
    let current = middle, target = middle, raf = 0;
    const step = () => {
      current += (target - current) * .16;
      if (Math.abs(target - current) < .05) current = target;
      el.style.setProperty("--frame", String(Math.round(current)));
      raf = current === target ? 0 : requestAnimationFrame(step);
    };
    const look = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const dx = (e.clientX - (r.left + r.width / 2)) / (innerWidth / 2);
      target = middle + Math.max(-1, Math.min(1, dx)) * middle;
      raf ||= requestAnimationFrame(step);
    };
    addEventListener("pointermove", look, { passive: true });
    return () => { removeEventListener("pointermove", look); cancelAnimationFrame(raf); };
  }, []);
  return (
    <picture ref={box} className={`mascot mascot-look ${className}`} aria-hidden="true">
      <source media="(hover: none), (prefers-reduced-motion: reduce)" srcSet={`${dir}/wave.webp`} />
      <img src={`${dir}/look.webp`} alt="" width={431} height={640} loading="lazy" decoding="async" draggable={false} />
    </picture>
  );
}
