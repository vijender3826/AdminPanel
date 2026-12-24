/** Snow settled on the letters of the headings and on the top edge of the role cards and the main button.
 *  The shape comes from the glyphs themselves: each letter is drawn off screen and snow is laid on its highest pixels. */
const TEXT = ".hero-title > span, main h1:not(.hero-title), main .h2:not(dialog .h2), main .display:not(h1)";
const BOX = ".role-link, .hero-btn";

type Dot = [x: number, y: number, r: number];

/** Smooth repeatable noise, 0..1 */
function wave(x: number, seed: number) {
  return .5 + .25 * Math.sin(x * 1.7 + seed) + .15 * Math.sin(x * 3.9 + seed * 2.3) + .1 * Math.sin(x * 7.3 + seed * 4.1);
}

/** Repeatable scatter, 0..1 */
const scatter = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

/** Snow for one run of touching columns. `top` is the surface height per column. */
function pile(dots: Dot[], x0: number, top: number[], size: number, seed: number) {
  const n = top.length, step = Math.max(1, size * .16);
  const at = (i: number) => top[Math.max(0, Math.min(n - 1, Math.round(i)))];
  for (let i = 0; i <= n - 1; i += step) {
    const slope = Math.abs(at(i + step) - at(i - step)) / (2 * step);
    if (slope > 2.4) continue;
    const edge = Math.min(1, .55 + Math.min(i, n - 1 - i) / (size * 1.6));
    const r = size * (.42 + .4 * wave((x0 + i) / size * .55, seed)) * (1 - slope * .3) * edge;
    dots.push([x0 + i, at(i) - r * .3, r]);
  }
  // a rounded drip here and there
  for (let i = size * (.7 + 2.6 * scatter(seed)), k = 1; i < n - size * .6; i += size * (1.5 + 7 * scatter(seed + k++))) {
    if (Math.abs(at(i + 2) - at(i - 2)) > 3) continue;
    const length = size * (.35 + 1.5 * scatter(seed + k * 3.3) ** 1.6);
    for (let j = 0; j <= 1; j += .125) dots.push([x0 + i, at(i) + length * j, size * (.44 - .17 * j)]);
  }
}

const scratch = document.createElement("canvas");
const pen = scratch.getContext("2d", { willReadFrequently: true })!;

function letters(host: HTMLElement, canvas: HTMLCanvasElement, box: DOMRect): Dot[] {
  const dots: Dot[] = [], style = getComputedStyle(host), size = parseFloat(style.fontSize);
  const walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT), range = document.createRange();
  scratch.width = Math.ceil(size * 1.6); scratch.height = Math.ceil(size * 1.7);
  pen.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
  const ascent = pen.measureText("H").fontBoundingBoxAscent, pad = Math.ceil(size * .2);
  let index = 0;
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (canvas.contains(node)) continue;
    const text = node.nodeValue!;
    for (let i = 0; i < text.length; i++) {
      if (!text[i].trim()) continue;
      range.setStart(node, i); range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      if (!r.width) continue;
      pen.clearRect(0, 0, scratch.width, scratch.height);
      pen.fillText(text[i], pad, pad + ascent);
      const { data, width, height } = pen.getImageData(0, 0, scratch.width, scratch.height);
      const left = r.left - box.left - pad, upper = r.top - box.top - pad;
      let run: number[] = [], start = 0;
      const flush = () => { if (run.length > size * .05) pile(dots, left + start, run, size * .085, ++index * 1.9); run = []; };
      for (let x = 0; x < width; x++) {
        let y = 0;
        while (y < height && data[(y * width + x) * 4 + 3] < 128) y++;
        if (y === height) { flush(); continue; }
        // a jump in height starts a new ledge (the arm of an r, the bar of a t)
        if (run.length && Math.abs(upper + y - run[run.length - 1]) > size * .09) flush();
        if (!run.length) start = x;
        run.push(upper + y);
      }
      flush();
    }
  }
  return dots;
}

function ledge(host: HTMLElement): Dot[] {
  const dots: Dot[] = [], w = host.offsetWidth, r = Math.min(parseFloat(getComputedStyle(host).borderTopLeftRadius) || 0, host.offsetHeight / 2);
  const inset = r * .35;
  const top: number[] = [];
  for (let x = inset; x < w - inset; x++) {
    const d = Math.max(0, r - Math.min(x, w - x));
    top.push(r - Math.sqrt(Math.max(0, r * r - d * d)));
  }
  pile(dots, inset, top, Math.min(9, host.offsetHeight * .11), w * .37);
  return dots;
}

function paint(ctx: CanvasRenderingContext2D, dots: Dot[], grow: number) {
  const pass = (color: string, extra: number, dy: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y, r] of dots) {
      const q = r * grow + extra;
      if (q <= 0) continue;
      ctx.moveTo(x + q, y + dy); ctx.arc(x, y + dy + r * (1 - grow) * .6, q, 0, 7);
    }
    ctx.fill();
  };
  pass("#7fb0c6", .7, .3);
  pass("#c5e2ef", 0, 0);
  pass("#ffffff", -.5, -1.1);
}

/** Starts adding snow and keeps it in place through route changes, resizes and font loading. Returns a clean-up. */
export function startSnowCaps() {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const caps = new Map<HTMLElement, { canvas: HTMLCanvasElement; grow: number; seen: boolean; timer: number; draw(): void }>();

  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    const cap = caps.get(e.target as HTMLElement);
    if (!e.isIntersecting || !cap || cap.seen) return;
    cap.seen = true;
    seen.unobserve(e.target);
    const from = performance.now() + 500; // after the heading's own entrance
    const step = () => {
      const t = still ? 1 : Math.max(0, Math.min(1, (performance.now() - from) / 4200));
      cap.grow = 1 - (1 - t) ** 2;
      cap.draw();
      if (t < 1) cap.timer = window.setTimeout(step, 50);
    };
    step();
  }), { threshold: .2 });
  const sized = new ResizeObserver(entries => entries.forEach(e => { const c = caps.get(e.target as HTMLElement); if (c?.seen) { c.canvas.dataset.old = "1"; c.draw(); } }));

  function add(host: HTMLElement) {
    const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d")!;
    canvas.className = "snow-cap";
    canvas.setAttribute("aria-hidden", "true");
    const isText = host.matches(TEXT);
    let dots: Dot[] = [];
    const cap = {
      canvas, grow: 0, seen: false, timer: 0,
      draw() {
        const pad = 26, scale = Math.min(devicePixelRatio || 1, 2);
        if (!dots.length || canvas.dataset.old) {
          delete canvas.dataset.old;
          dots = isText ? letters(host, canvas, host.getBoundingClientRect()) : ledge(host);
          canvas.width = (host.offsetWidth + pad * 2) * scale; canvas.height = (host.offsetHeight + pad * 2) * scale;
          // role cards have a border, and absolute children start inside it
          canvas.style.cssText = `left:${-pad - host.clientLeft}px;top:${-pad - host.clientTop}px;width:${host.offsetWidth + pad * 2}px;height:${host.offsetHeight + pad * 2}px`;
        }
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.translate(pad, pad);
        if (cap.grow > 0) paint(ctx, dots, cap.grow);
      },
    };
    host.classList.add("snow-host");
    host.append(canvas);
    caps.set(host, cap);
    seen.observe(host);
    sized.observe(host);
  }
  function drop(host: HTMLElement) {
    const cap = caps.get(host)!;
    clearTimeout(cap.timer);
    cap.canvas.remove();
    host.classList.remove("snow-host");
    seen.unobserve(host); sized.unobserve(host);
    caps.delete(host);
  }
  function scan() {
    for (const [host, cap] of caps) if (!host.isConnected || !host.contains(cap.canvas)) drop(host);
    document.querySelectorAll<HTMLElement>(`${TEXT}, ${BOX}`).forEach(host => caps.has(host) || add(host));
  }
  let stopped = false;
  const changes = new MutationObserver(scan);
  document.fonts.ready.then(() => {
    if (stopped) return;
    scan();
    changes.observe(document.getElementById("root")!, { childList: true, subtree: true });
  });
  return () => {
    stopped = true;
    changes.disconnect(); seen.disconnect(); sized.disconnect();
    [...caps.keys()].forEach(drop);
  };
}
