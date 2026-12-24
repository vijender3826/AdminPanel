// Every sound is made here with Web Audio, so there are no audio files to load or license.
// The tune is the chorus of "Jingle Bells" (James Pierpont, 1857, public domain).

const BEAT = .29;
const E = 659.25, G = 783.99, C = 523.25, D = 587.33, F = 698.46;
// [note, beats]
const TUNE: [number, number][] = [
  [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, .5], [E, 4],
  [F, 1], [F, 1], [F, 1.5], [F, .5], [F, 1], [E, 1], [E, 1.5], [E, .5], [G, 1], [G, 1], [F, 1], [D, 1], [C, 4],
];

let ctx: AudioContext | undefined;
let playing: GainNode | undefined;

/** Browsers allow sound only after a click, tap or key press. Call this from one. */
export function unlock() {
  ctx ??= new AudioContext();
  return ctx.resume();
}
export const isUnlocked = () => ctx?.state === "running";

function chime(out: AudioNode, freq: number, at: number) {
  const c = ctx!;
  for (const [ratio, level, length] of [[1, .5, 1.5], [2, .28, 1], [3.01, .16, .6], [4.7, .09, .3]]) {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.value = freq * 2 * ratio;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level * .2, at + .004);
    g.gain.exponentialRampToValueAtTime(.0001, at + length);
    o.connect(g).connect(out);
    o.start(at); o.stop(at + length);
  }
}

/** One shake of a strap of small harness bells. */
function shake(out: AudioNode, at: number, level: number) {
  const c = ctx!;
  for (let i = 0; i < 7; i++) {
    const o = c.createOscillator(), g = c.createGain(), t = at + Math.random() * .035;
    o.type = "triangle";
    o.frequency.value = 3100 + i * 640 + Math.random() * 260;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level * .035, t + .003);
    g.gain.exponentialRampToValueAtTime(.00001, t + .13 + Math.random() * .12);
    o.connect(g).connect(out);
    o.start(t); o.stop(t + .28);
  }
}

/** Sleigh bells that travel from the left speaker to the right, with the tune on top. */
export function playFlight(seconds: number) {
  if (!isUnlocked() || seconds < 1) return;
  stopBells();
  const c = ctx!, now = c.currentTime + .05, end = now + seconds;
  const main = c.createGain(), pan = c.createStereoPanner(), sleigh = c.createGain();
  main.gain.value = 1.2;
  main.connect(c.destination);
  pan.pan.setValueAtTime(-.85, now); pan.pan.linearRampToValueAtTime(.85, end);
  sleigh.gain.setValueAtTime(.12, now);
  sleigh.gain.linearRampToValueAtTime(1, now + seconds * .45);
  sleigh.gain.linearRampToValueAtTime(.05, end);
  sleigh.connect(pan).connect(main);
  for (let t = now, i = 0; t < end - .3; t += BEAT, i++) shake(sleigh, t, i % 2 ? .6 : 1);
  let at = now + BEAT * 2;
  for (const [note, beats] of TUNE) {
    if (at > end - .8) break;
    chime(main, note, at);
    at += beats * BEAT;
  }
  playing = main;
}

export function stopBells() {
  const p = playing;
  playing = undefined;
  if (!p || !ctx) return;
  p.gain.setTargetAtTime(0, ctx.currentTime, .06);
  setTimeout(() => p.disconnect(), 400);
}
