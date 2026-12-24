import { useEffect, useRef } from "react";

type Flake = { x: number; y: number; z: number; r: number; turn: number; spin: number; sway: number; kind: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; r: number };

const SPRITE = 96;

function sprite(draw: (c: CanvasRenderingContext2D) => void) {
  const s = document.createElement("canvas");
  s.width = s.height = SPRITE;
  const c = s.getContext("2d")!;
  c.translate(SPRITE / 2, SPRITE / 2);
  draw(c);
  return s;
}

/** A soft snowball first, then three six-pointed ice stars. */
function sprites(dark: boolean) {
  const ball = sprite(c => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 44);
    g.addColorStop(0, "#fff"); g.addColorStop(.55, dark ? "#ffffffe6" : "#fffffff5");
    g.addColorStop(.75, dark ? "#e4f6ff66" : "#8fc0d8a6"); g.addColorStop(1, "#8fc0d800");
    c.fillStyle = g;
    c.fillRect(-48, -48, 96, 96);
  });
  const star = (arms: [number, number][], core: number) => sprite(c => {
    const lines = (color: string, width: number) => {
      c.strokeStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = "round";
      c.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3, u = Math.sin(a), v = -Math.cos(a);
        const p = (along: number, side: number): [number, number] => [u * along - v * side, v * along + u * side];
        c.moveTo(0, 0); c.lineTo(...p(40, 0));
        for (const [from, len] of arms) { c.moveTo(...p(from + len, len)); c.lineTo(...p(from, 0)); c.lineTo(...p(from + len, -len)); }
        if (core) { c.moveTo(...p(core, 0)); c.lineTo(Math.sin(a + Math.PI / 3) * core, -Math.cos(a + Math.PI / 3) * core); }
      }
      c.stroke();
    };
    lines(dark ? "#6fd6ff40" : "#3f8fb52e", 10);
    lines(dark ? "#e9f9ff" : "#72b6d4", 4.6);
    lines(dark ? "#ffffff" : "#d9f3fd", 1.8);
  });
  return [ball, star([[16, 9], [27, 8]], 0), star([[24, 10]], 13), star([[12, 7], [21, 8], [31, 6]], 8)];
}

/** Snow and ice stars over the whole window. `sleigh` leaves a trail of gold dust while it is on screen. */
export function Snowfall({ sleigh }: { sleigh: React.RefObject<HTMLElement> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!, c = el.getContext("2d")!, root = document.documentElement;
    let w = 0, h = 0, raf = 0, last = 0, flakes: Flake[] = [], art = sprites(root.dataset.theme === "dark");
    const sparks: Spark[] = [];
    const make = (y: number): Flake => {
      const ice = Math.random() < .3, z = .35 + Math.random() * .65; // z: 1 is nearest
      return {
        x: Math.random() * w, y, z, r: ice ? 7 + z * 11 : 2 + z * z * 5.5, turn: Math.random() * 6,
        spin: (Math.random() - .5) * 1.2, sway: Math.random() * 6, kind: ice ? 1 + Math.floor(Math.random() * 3) : 0,
      };
    };
    const size = () => {
      const scale = Math.min(devicePixelRatio || 1, 1.5), before = w;
      w = innerWidth; h = innerHeight;
      el.width = w * scale; el.height = h * scale;
      c.setTransform(scale, 0, 0, scale, 0, 0);
      if (before !== w) flakes = Array.from({ length: Math.round(Math.min(110, 30 + w * h / 16000)) }, () => make(Math.random() * h));
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(.05, (now - last) / 1000), t = now / 1000;
      last = now;
      c.clearRect(0, 0, w, h);
      const wind = Math.sin(t * .23) * 16 + 8;
      for (const f of flakes) {
        f.y += (24 + f.z * 52) * (f.kind ? .8 : 1) * dt;
        f.x += (wind * f.z + Math.sin(t * .9 + f.sway) * 15) * dt;
        f.turn += f.spin * dt;
        if (f.y > h + 24) Object.assign(f, make(-24));
        if (f.x > w + 24) f.x = -24; else if (f.x < -24) f.x = w + 24;
        c.globalAlpha = .45 + f.z * .5;
        if (f.kind) {
          c.save(); c.translate(f.x, f.y); c.rotate(f.turn);
          c.drawImage(art[f.kind], -f.r, -f.r, f.r * 2, f.r * 2); c.restore();
        } else c.drawImage(art[0], f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
      }
      const s = sleigh.current?.getBoundingClientRect();
      if (s && s.right > 0 && s.left < w) for (let i = 0; i < 2; i++) sparks.push({
        x: s.left + Math.random() * s.width * .5, y: s.bottom - Math.random() * s.height * .22,
        vx: -30 - Math.random() * 50, vy: 8 + Math.random() * 26, life: 1, r: 1.5 + Math.random() * 3.5,
      });
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life -= dt * .62;
        if (p.life <= 0) { sparks.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        const q = p.r * (.5 + p.life) * (1 + .4 * Math.sin(now / 60 + i));
        c.globalAlpha = p.life; c.fillStyle = i % 3 ? "#ffb920" : "#ffe07a";
        c.beginPath(); // four-pointed twinkle
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, d = k % 2 ? q * .35 : q * 1.5; c.lineTo(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d); }
        c.fill();
      }
      c.globalAlpha = 1;
    };
    const theme = new MutationObserver(() => { art = sprites(root.dataset.theme === "dark"); });
    theme.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    size();
    addEventListener("resize", size);
    raf = requestAnimationFrame(t => { last = t; frame(t); }); // the browser pauses this in a hidden tab
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); theme.disconnect(); };
  }, [sleigh]);
  return <canvas ref={canvas} className="snowfall" aria-hidden="true" />;
}
