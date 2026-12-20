#!/usr/bin/env python3
"""Synthesised score + sound design for the CollabSkool film (no samples, no licences).

120 BPM, F major (F - Dm - Bb - C). Every SFX is placed from render.CUES so it lands on the picture.
  python audio.py out/film.wav
"""
import sys
import wave
from itertools import accumulate

import numpy as np

from render import CUES, DUR

SR = 48000
N = int(SR * (DUR + 0.2))
rng = np.random.default_rng(7)
BEAT = 0.5
GRID0 = 0.45  # beat grid offset so a downbeat lands on the logo slam (0.95 s)


def tt(d):
    return np.arange(int(SR * d)) / SR


def place(buf, sig, t, gain=1.0):
    i = int(t * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i] * gain


def env(n, a=0.005, d=0.3):
    x = np.arange(n) / SR
    return np.minimum(1, x / max(a, 1e-4)) * np.exp(-x / d)


def lp(x, cutoff):
    """One-pole low-pass."""
    a = np.exp(-2 * np.pi * cutoff / SR)
    out = list(accumulate(x * (1 - a), lambda p, v: p * a + v))
    return np.asarray(out)


def hp(x, cutoff):
    return x - lp(x, cutoff)


def note(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def saw(f, d, detune=(0, -0.08, 0.08)):
    t = tt(d)
    s = np.zeros_like(t)
    for dt in detune:
        ff = f * 2 ** (dt / 12)
        s += 2 * ((t * ff + rng.random()) % 1) - 1
    return s / len(detune)


# ------------------------------------------------------------------ music
CHORDS = [(53, [65, 69, 72]), (50, [62, 65, 69]), (46, [62, 65, 70]), (48, [64, 67, 72])]  # F Dm Bb C


def music():
    L = np.zeros(N)
    bar = 4 * BEAT
    start = GRID0 - 2 * BEAT  # pad starts a little before the slam
    end = 21.45
    # pad
    k = 0
    tb = start
    while tb < end:
        root, ch = CHORDS[k % 4]
        d = bar + 0.6
        sig = sum(saw(note(m), d) for m in ch) / 3
        sig = lp(sig, 1400 + 900 * min(1, tb / 18))
        e = np.minimum(1, tt(d) / 0.25) * np.minimum(1, (d - tt(d)) / 0.6)
        place(L, sig * e, max(0, tb), 0.16)
        # bass
        for b in range(8):
            t0 = tb + b * BEAT / 2
            if t0 < 0.95 or t0 > end:
                continue
            nd = 0.22
            f = note(root - 12 + (12 if b % 4 == 3 else 0))
            x = tt(nd)
            bs = np.tanh(2.2 * np.sin(2 * np.pi * f * x)) * env(len(x), 0.004, 0.12)
            place(L, bs, t0, 0.22)
        # pluck arp from scene 2
        if tb > 4.4:
            pat = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[0] + 12, ch[2]]
            for s16 in range(16):
                t0 = tb + s16 * BEAT / 4
                if t0 > end:
                    break
                m = pat[s16 % 8] + 12
                x = tt(0.25)
                pl = (np.sin(2 * np.pi * note(m) * x) + 0.3 * np.sin(4 * np.pi * note(m) * x)) * env(len(x), 0.002, 0.07)
                place(L, pl, t0, 0.07 if s16 % 4 else 0.1)
        tb += bar
        k += 1
    # sidechain pump on every beat after the slam
    pump = np.ones(N)
    t0 = 0.95
    while t0 < end:
        i = int(t0 * SR)
        n = int(BEAT * SR)
        x = np.arange(n) / (BEAT * SR)
        seg = 1 - 0.55 * np.exp(-x * 7)
        pump[i:i + n] = seg[: max(0, min(n, N - i))]
        t0 += BEAT
    L *= pump
    # drums
    t0 = 0.95
    while t0 < end:
        x = tt(0.4)
        ph = np.cumsum(2 * np.pi * (45 + 110 * np.exp(-x * 30)) / SR)
        kick = np.sin(ph) * env(len(x), 0.001, 0.16)
        place(L, kick, t0, 0.55)
        if t0 > 2.4:
            hh = hp(rng.standard_normal(int(0.06 * SR)), 7000) * env(int(0.06 * SR), 0.001, 0.018)
            place(L, hh, t0 + BEAT / 2, 0.16)
        if t0 > 5.0 and int(round((t0 - 0.95) / BEAT)) % 2 == 1:
            n_ = int(0.25 * SR)
            sn = hp(rng.standard_normal(n_), 1500) * env(n_, 0.001, 0.07) + np.sin(2 * np.pi * 190 * tt(0.25)) * env(n_, 0.001, 0.05)
            place(L, sn, t0, 0.17)
        t0 += BEAT
    # final chord, long tail
    x = tt(2.6)
    fin = sum(saw(note(m), 2.6) for m in (53, 60, 65, 69, 72, 77)) / 6
    fin = lp(fin, 2200) * np.exp(-x / 0.9) * np.minimum(1, x / 0.01)
    place(L, fin, 21.45, 0.32)
    return L


# ------------------------------------------------------------------ sfx
def whoosh(d=0.75):
    n = int(SR * d)
    x = np.linspace(0, 1, n)
    nz = rng.standard_normal(n)
    out = np.zeros(n)
    # sweep a band through the noise by crossfading low-passed copies
    lo, hi = lp(nz, 500), lp(nz, 3500)
    sweep = np.sin(np.pi * x)
    out = lo * (1 - sweep) + hi * sweep
    out = hp(out, 200)
    return out * np.sin(np.pi * x) ** 2


def impact():
    x = tt(1.6)
    ph = np.cumsum(2 * np.pi * (38 + 90 * np.exp(-x * 14)) / SR)
    boom = np.sin(ph) * np.exp(-x / 0.45)
    crack = lp(rng.standard_normal(len(x)), 2500) * np.exp(-x / 0.05)
    return boom * 0.9 + crack * 0.35


def popfx():
    x = tt(0.12)
    f = 900 + 1400 * np.exp(-x * 60)
    return np.sin(np.cumsum(2 * np.pi * f / SR)) * env(len(x), 0.001, 0.03)


def tick():
    n = int(0.03 * SR)
    return hp(rng.standard_normal(n), 3000) * env(n, 0.0005, 0.006)


def tap():
    x = tt(0.09)
    return np.sin(2 * np.pi * 320 * x) * env(len(x), 0.001, 0.02) + 0.5 * np.pad(tick(), (0, len(x) - len(tick())))


def chime():
    x = tt(1.2)
    s = np.zeros_like(x)
    for m, dl in ((84, 0), (88, 0.07), (91, 0.14)):
        y = np.zeros_like(x)
        i = int(dl * SR)
        xx = x[: len(x) - i]
        y[i:] = (np.sin(2 * np.pi * note(m) * xx) + 0.25 * np.sin(2 * np.pi * note(m) * 2.01 * xx)) * np.exp(-xx / 0.35)
        s += y
    return s / 3


def coin():
    x = tt(0.25)
    f = note(96 + rng.integers(0, 5))
    return (np.sin(2 * np.pi * f * x) + 0.5 * np.sin(2 * np.pi * f * 1.5 * x)) * env(len(x), 0.001, 0.05)


def cash():
    x = tt(0.6)
    s = sum(np.sin(2 * np.pi * note(m) * x) * np.exp(-x / 0.2) for m in (89, 93, 96, 101))
    return s / 4 + 0.3 * hp(rng.standard_normal(len(x)), 5000) * np.exp(-x / 0.04)


def rec():
    x = tt(0.18)
    return np.sin(2 * np.pi * 1200 * x) * env(len(x), 0.002, 0.05) + 0.6 * np.pad(tick(), (0, len(x) - len(tick())))


def riser(d):
    n = int(SR * d)
    x = np.linspace(0, 1, n)
    nz = hp(lp(rng.standard_normal(n), 6000), 600)
    tone = np.sin(np.cumsum(2 * np.pi * (200 + 900 * x ** 2) / SR))
    return (nz * 0.6 + tone * 0.25) * x ** 2.2


def sfx():
    L = np.zeros(N)
    for t in CUES["whoosh"]:
        place(L, whoosh(), t - 0.05, 0.45)
    for t in CUES["impact"]:
        place(L, impact(), t, 0.7)
    for t in CUES["pop"]:
        place(L, popfx(), t, 0.22)
    for t in CUES["select"]:
        place(L, chime(), t, 0.3)
    for t in CUES["type"]:
        place(L, tick(), t, 0.35)
    for t in CUES["tap"]:
        place(L, tap(), t, 0.5)
    for t in CUES["chime"]:
        place(L, chime(), t, 0.42)
    for t in CUES["rec"]:
        place(L, rec(), t, 0.35)
    for t in CUES["tick"]:
        place(L, popfx(), t, 0.18)
    for t in CUES["coin"]:
        place(L, coin(), t + 0.45, 0.16)
    for t in CUES["cash"]:
        place(L, cash(), t, 0.45)
    for a, b in CUES["riser"]:
        place(L, riser(b - a), a, 0.3)
    return L


def reverb(x, seconds=1.8, seed=3):
    r = np.random.default_rng(seed)
    n = int(SR * seconds)
    ir = r.standard_normal(n) * np.exp(-np.arange(n) / SR / (seconds / 5))
    ir = lp(ir, 5000)
    ir /= np.sqrt((ir ** 2).sum())
    m = len(x) + n
    nfft = 1 << (m - 1).bit_length()
    y = np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ir, nfft), nfft)[: len(x)]
    return y


def main(out):
    mus = music()
    fx = sfx()
    dry = mus + fx
    L = dry + 0.22 * reverb(dry, seed=3)
    R = dry + 0.22 * reverb(dry, seed=11)
    # end fade
    fade = np.ones(N)
    a, b = int((DUR - 0.6) * SR), N
    fade[a:b] = np.linspace(1, 0, b - a) ** 2
    st = np.stack([L, R], 1) * fade[:, None]
    st = np.tanh(st * 1.4) / np.tanh(1.4)
    st /= np.abs(st).max() / 0.89
    pcm = (st * 32767).astype(np.int16)
    with wave.open(out, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(out)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "out/film.wav")
