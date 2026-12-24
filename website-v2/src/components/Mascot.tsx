import { useTheme } from "./ThemeToggle";
import { useEffect, useRef } from "react";
import { XMAS } from "../christmas/season";
import { useClientValue } from "./useClientValue";

export type Pose = "wave" | "point" | "phone" | "camera" | "megaphone" |
  "envelope" | "thumbs" | "laptop" | "sleep" | "peek";

const seasonal: Partial<Record<Pose, [number, number]>> = {
  envelope: [1105, 1423], megaphone: [1199, 1312], phone: [1199, 1312],
};

export function Mascot({ pose, className = "", eager = false }: { pose: Pose; className?: string; eager?: boolean }) {
  const lavender = useTheme() === "lavender";
  const festive = useClientValue(XMAS, false) && seasonal[pose];
  const [width, height] = festive || [627, 627];
  return (
    <span className={`mascot mascot-${pose} ${className}`} aria-hidden="true">
      <img src={`/mascot/${festive ? (lavender ? "christmas/lavender/" : "christmas/") : ""}${pose}.webp`} alt="" width={width} height={height}
        loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} />
    </span>
  );
}

// Keep a static, lazy-loaded front view for touch screens and reduced motion.
// Fetch the other poses only when someone actually moves near the FAQ.
export function LookingMascot({ className = "" }: { className?: string }) {
  const box = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const image = box.current!;
    const media = matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)");
    const frames = new Map<number, HTMLImageElement>();
    let target = 3;
    const show = (index: number) => {
      target = index;
      let frame = frames.get(index);
      if (!frame) {
        frame = new Image();
        frames.set(index, frame);
        frame.onload = () => {
          if (target === index && image.isConnected) image.src = frame!.src;
        };
        frame.src = index === 3 ? "/mascot/look.webp" : `/mascot/look-${index}.webp`;
      }
      if (frame.complete && frame.naturalWidth && image.src !== frame.src) image.src = frame.src;
    };
    const look = (event: PointerEvent) => {
      const r = image.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const dx = (event.clientX - r.left - r.width / 2) / (innerWidth * .42);
      show(Math.max(1, Math.min(6, Math.round(3.4 + 2.6 * dx))));
    };
    const sync = () => {
      if (media.matches) addEventListener("pointermove", look, { passive: true });
      else { removeEventListener("pointermove", look); if (target !== 3) show(3); }
    };
    sync();
    media.addEventListener("change", sync);
    return () => {
      media.removeEventListener("change", sync);
      removeEventListener("pointermove", look);
      frames.forEach(frame => { frame.onload = null; });
    };
  }, []);
  return (
    <span className={`mascot mascot-look ${className}`} aria-hidden="true">
      <img ref={box} src="/mascot/look.webp" alt="" width={512} height={512} loading="lazy" decoding="async" draggable={false} />
    </span>
  );
}
