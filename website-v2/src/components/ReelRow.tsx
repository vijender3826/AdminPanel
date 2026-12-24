import { useEffect, useRef, useState } from "react";

// One 5 x 2 sheet holds all ten clips, so a single video decoder feeds every card and they stay in sync.
const COLS = 5;
const ROWS = 2;
const TILE_RATIO = 384 / 540;
const BLEED = 0.018; // crop a sliver of each tile so its neighbour never shows
const PITCH = 196;
const SPEED = 50; // units per second, right to left
const COAST = 0.05; // share of the fling speed left after one second

/** Reels on the inside of a cylinder: upright in the middle, taller and leaning at the screen edges. */
export function ReelRow() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    pausedRef.current = paused;
    if (paused) video.current?.pause();
    else if (video.current?.src) video.current.play().catch(() => {});
  }, [paused]);

  useEffect(() => {
    const el = canvas.current!;
    const clip = video.current!;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    const poster = new Image();
    let width = 0, height = 0, unit = 1;
    let scroll = 0, velocity = 0, videoAlpha = 0;
    let dragging = false, lastX = 0, lastMove = 0;
    let frame = 0, before = 0, visible = true;
    let pageReady = false; // the 1.3 MB clip and the movement wait until the text and pictures are in

    const card = (index: number, mid: number, half: number) => {
      const t = index * PITCH - scroll;
      const x = t * (1 + 0.083 * (t / half) ** 2);
      const w = 170 + 48 * Math.min(1.3, Math.abs(x) / half) ** 2;
      const edge = (at: number) => 280 + 92 * Math.min(1.15, Math.abs(at) / half) ** 2.6;
      const left = mid + (x - w / 2) * unit;
      const right = mid + (x + w / 2) * unit;
      if (right < 0 || left > width) return;
      const hl = edge(x - w / 2) * unit / 2;
      const hr = edge(x + w / 2) * unit / 2;
      const cy = height / 2 - 12 * Math.min(1, Math.abs(x) / half) ** 2 * unit + 6 * unit;
      const r = 15 * unit;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo((left + right) / 2, cy - (hl + hr) / 2);
      ctx.arcTo(right, cy - hr, right, cy + hr, r);
      ctx.arcTo(right, cy + hr, left, cy + hl, r);
      ctx.arcTo(left, cy + hl, left, cy - hl, r);
      ctx.arcTo(left, cy - hl, right, cy - hr, r);
      ctx.closePath();
      ctx.fillStyle = "#8fbfae";
      ctx.fill();
      ctx.clip();

      const tile = ((index % (COLS * ROWS)) + COLS * ROWS) % (COLS * ROWS);
      const dh = Math.max(2 * Math.max(hl, hr), (right - left) / TILE_RATIO);
      const dw = dh * TILE_RATIO;
      const dx = (left + right - dw) / 2;
      const paint = (source: CanvasImageSource, sw: number, sh: number) => {
        const tw = sw / COLS, th = sh / ROWS;
        ctx.drawImage(source, (tile % COLS + BLEED) * tw, (Math.floor(tile / COLS) + BLEED) * th,
          tw * (1 - 2 * BLEED), th * (1 - 2 * BLEED), dx, cy - dh / 2, dw, dh);
      };
      if (videoAlpha < 1 && poster.complete && poster.naturalWidth) paint(poster, poster.naturalWidth, poster.naturalHeight);
      if (videoAlpha > 0) {
        ctx.globalAlpha = videoAlpha;
        paint(clip, clip.videoWidth, clip.videoHeight);
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      // Play badge, bottom left
      const pr = 15 * unit;
      const px = left + 12 * unit + pr;
      const py = cy + hl - 14 * unit - pr;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,.34)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.55)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px - pr * .28, py - pr * .42);
      ctx.lineTo(px + pr * .46, py);
      ctx.lineTo(px - pr * .28, py + pr * .42);
      ctx.closePath();
      ctx.fillStyle = "#fff";
      ctx.fill();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const half = width / 2 / unit * .98;
      const reach = Math.ceil(half / PITCH) + 1;
      const middle = Math.round(scroll / PITCH);
      for (let i = middle - reach; i <= middle + reach; i++) card(i, width / 2, half);
    };

    const tick = (now: number) => {
      const dt = Math.min(.05, (now - before) / 1000);
      before = now;
      if (!dragging) {
        scroll += velocity * dt;
        velocity = Math.abs(velocity) < 2 ? 0 : velocity * COAST ** dt;
        if (!motion.matches && !pausedRef.current) scroll += SPEED * dt;
      }
      if (clip.readyState >= 2 && !clip.error && clip.videoWidth) videoAlpha = Math.min(1, videoAlpha + dt * 2.5);
      draw();
      frame = requestAnimationFrame(tick);
    };

    const run = () => {
      cancelAnimationFrame(frame);
      if (!pageReady) draw(); // one still picture until the page has loaded
      else if (visible && !document.hidden) {
        before = performance.now();
        frame = requestAnimationFrame(tick);
        if (clip.src && !pausedRef.current) clip.play().catch(() => { /* the poster stays */ });
      } else clip.pause();
    };

    const applyMotion = () => {
      setStill(motion.matches);
      if (motion.matches || connection?.saveData) {
        clip.pause();
        clip.removeAttribute("src");
        videoAlpha = 0;
      } else if (pageReady && !clip.src) {
        clip.muted = true; // React does not reliably write the attribute autoplay needs
        clip.src = "/hero/reels.mp4";
      }
      run();
    };

    const resize = () => {
      const box = el.getBoundingClientRect();
      // The entrance animation moves the row but does not scale it, so this box is its real size.
      width = box.width;
      height = box.height;
      unit = height / 400;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const down = (e: PointerEvent) => {
      if (e.button) return;
      dragging = true;
      velocity = 0;
      lastX = e.clientX;
      lastMove = e.timeStamp;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const delta = (lastX - e.clientX) / unit;
      const dt = Math.max(1, e.timeStamp - lastMove) / 1000;
      scroll += delta;
      velocity = velocity * .7 + Math.max(-4000, Math.min(4000, delta / dt)) * .3;
      lastX = e.clientX;
      lastMove = e.timeStamp;
    };
    const up = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (e.timeStamp - lastMove > 90 || motion.matches) velocity = 0; // held still before letting go
    };

    poster.onload = () => { if (!pageReady) draw(); };
    poster.src = "/hero/reels.webp";
    const sizes = new ResizeObserver(resize);
    sizes.observe(el);
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
    io.observe(el);
    motion.addEventListener("change", applyMotion);
    document.addEventListener("visibilitychange", run);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    resize();
    applyMotion();
    let wait = 0;
    const loaded = () => { wait = window.setTimeout(() => { pageReady = true; applyMotion(); }, 600); };
    if (document.readyState === "complete") loaded();
    else window.addEventListener("load", loaded, { once: true });
    return () => {
      clearTimeout(wait);
      window.removeEventListener("load", loaded);
      cancelAnimationFrame(frame);
      sizes.disconnect();
      io.disconnect();
      motion.removeEventListener("change", applyMotion);
      document.removeEventListener("visibilitychange", run);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      clip.pause();
      clip.removeAttribute("src");
    };
  }, []);

  return (
    <div className="reel-row">
      <canvas ref={canvas} role="img" aria-label="A moving row of short product reels: fashion, skincare, coffee, tech, plants and pottery" />
      <video ref={video} loop muted playsInline preload="auto" aria-hidden="true" tabIndex={-1} />
      {!still && (
        <button type="button" className="reel-pause" onClick={() => setPaused(p => !p)}
          aria-label={paused ? "Play the reels" : "Pause the reels"}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
            {paused ? <path d="M8 5v14l11-7Z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
          </svg>
        </button>
      )}
    </div>
  );
}
