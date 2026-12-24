// Runs before React and its stylesheet. No fonts, media or API requests are needed.
(() => {
  const delay = 500;
  const timeout = 5000;
  if (document.readyState === "complete" || performance.now() >= timeout) return;

  let overlay, frame;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const events = ["load", "pagehide", "keydown", "pointerdown", "wheel", "focusin"];
  const start = setTimeout(show, Math.max(0, delay - performance.now()));
  const limit = setTimeout(finish, timeout - performance.now());
  events.forEach(event => window.addEventListener(event, finish));

  function finish() {
    clearTimeout(start);
    clearTimeout(limit);
    events.forEach(event => window.removeEventListener(event, finish));
    motion.removeEventListener("change", finish);
    cancelAnimationFrame(frame);
    if (!overlay) return;
    if (motion.matches || !overlay.animate) return overlay.remove();
    overlay.style.pointerEvents = "none";
    overlay.animate([{ opacity: getComputedStyle(overlay).opacity }, { opacity: 0 }], { duration: 180, fill: "forwards" });
    setTimeout(() => overlay.remove(), 180);
  }

  function show() {
    if (document.readyState === "complete") return finish();
    const dark = document.documentElement.dataset.theme === "dark";
    const lavender = document.documentElement.dataset.theme === "lavender";
    overlay = document.createElement("div");
    overlay.id = "site-loader";
    overlay.setAttribute("role", "status");
    overlay.setAttribute("aria-label", "Loading CollabSkool");
    overlay.style.cssText = `
      position:fixed; inset:0; z-index:1000; display:grid; place-items:center;
      background:${lavender ? "rgba(250,248,255,.84)" : dark ? "rgba(4,21,20,.76)" : "rgba(244,251,248,.76)"};
      -webkit-backdrop-filter:blur(14px); backdrop-filter:blur(14px);
    `;
    // Each row pairs points across the two edges of a ribbon in logo-mark.svg.
    const bands = [
      [[85,499,318,412],[42,469,288,401],[14,420,259,388],[1,366,232,370],[4,310,212,345],[19,257,204,314],[43,206,209,282],[73,159,223,253],[109,116,243,228],[150,78,265,205],[196,47,290,184],[247,23,318,168],[301,7,348,156],[356,1,379,150],[412,4,411,151],[467,14,443,157],[519,33,473,168],[569,59,502,182],[615,90,532,192]],
      [[276,324,276,324],[314,359,289,281],[356,393,322,246],[398,425,360,216],[444,451,407,211],[495,466,451,229],[547,471,496,247],[600,464,543,248],[650,447,584,223],[695,419,613,185],[733,382,640,145],[764,339,671,108],[790,293,709,79],[815,246,753,59],[841,200,800,51],[871,156,849,51],[910,120,897,51],[951,86,945,51],[992,52,992,52]]
    ];
    const colors = lavender ? ["#ffd0a2", "#f8a1bc", "#f5b0d9", "#c3a8f0"] : dark
      ? ["#199989", "#55d4c2", "#c1fff2", "#49cbb9", "#199989"]
      : ["#02403c", "#0b8175", "#55dfcc", "#13a394", "#02403c"];
    const stops = colors.map((color, i) =>
      `<stop offset="${lavender ? i / 3 : [0, .32, .46, .58, 1][i]}" stop-color="${color}"/>`).join("");
    overlay.innerHTML = `<svg aria-hidden="true" viewBox="-80 -99 1160 700"
      style="width:clamp(112px,15vw,164px);height:auto;filter:drop-shadow(0 5px 5px #00363233)">
      <defs><linearGradient id="cs-ribbon" gradientUnits="userSpaceOnUse" x2="760" y2="240" spreadMethod="repeat">
        ${stops}
      </linearGradient></defs>
      <g fill="url(#cs-ribbon)"><path/><path/></g>
    </svg>`;
    const paths = overlay.querySelectorAll("path");
    const gradient = overlay.querySelector("linearGradient");
    const began = performance.now();

    // Smooth both edges through the sampled points, keeping the tips sharp.
    function edge(points) {
      let d = points[0].join(" ");
      for (let i = 1; i < points.length - 1; i++) {
        const [x, y] = points[i], [nx, ny] = points[i + 1];
        d += ` Q${x} ${y} ${(x + nx) / 2} ${(y + ny) / 2}`;
      }
      return d + " L" + points[points.length - 1].join(" ");
    }

    function draw(now) {
      const t = ((now - began) % 3200) / 3200;
      const { sin, cos, PI, round } = Math;
      const amplitude = 1 - (.5 + .5 * cos(2 * PI * t)) ** 6;
      bands.forEach((band, side) => {
        const outer = [], inner = [];
        band.forEach(([x, y, a, b], i) => {
          const u = i / (band.length - 1);
          const phase = 2 * PI * (.87 * u - t + side * .39);
          const twist = amplitude * (.76 * sin(phase) + .15 * sin(2 * phase + .3));
          const fold = (1 - cos(twist)) / 2;
          const tip = (side ? u : 1 - u) ** 5;
          const dx = amplitude * (12 * sin(phase + .6) + tip * 16 * cos(phase));
          const dy = amplitude * (18 + 19 * tip) * sin(phase - .2);
          outer.push([round(x + (a - x) * fold + dx), round(y + (b - y) * fold + dy)]);
          inner.push([round(a + (x - a) * fold + dx), round(b + (y - b) * fold + dy)]);
        });
        paths[side].setAttribute("d", "M" + edge(outer) + " L" + edge(inner.reverse()) + " Z");
      });
      gradient.setAttribute("gradientTransform", `translate(${760 * t} ${240 * t})`);
      if (!motion.matches) frame = requestAnimationFrame(draw);
    }

    draw(began);
    (document.body || document.documentElement).append(overlay);
    motion.addEventListener("change", finish);
    if (!motion.matches && overlay.animate) overlay.animate([{ opacity: 0 }, { opacity: 1 }], 170);
  }
})();
