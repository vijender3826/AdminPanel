#!/usr/bin/env python3
"""CollabSkool brand film: "Find your next collab."

Every frame is drawn in code (numpy + OpenCV + Pillow) and piped to ffmpeg.
One continuous camera move, one teal light line that does every job:
logo underline -> role selection -> OTP focus line -> Instagram bridge ->
brand/creator match -> shoot timeline -> payment rail -> headline -> end card.

  python render.py --preview            # 480x270 test render, fast
  python render.py --still 6.8          # one PNG at a time (seconds)
  python render.py --sheet              # contact sheet of key beats
  python render.py --width 3840         # final 4K master (see build.py)
"""
import argparse
import math
import os
import subprocess
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
FONT_DIR = os.path.join(SITE, "public", "fonts")
LOGO_PATH = os.path.join(SITE, "public", "brand", "logo-mark.png")

FPS = int(os.environ.get("FILM_FPS", "60"))
DUR = 24.0
NFRAMES = int(round(DUR * FPS))


def hexc(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


ACC = hexc("31c7ac")
BRIGHT = hexc("49dcbc")
DEEP = hexc("186154")
SOFT = hexc("d7f4ee")
INK = hexc("04100f")
C2 = hexc("0e2420")
C3 = hexc("163630")
EDGE = hexc("2a5952")
WHITE = hexc("f4f7f5")
MUTED = hexc("9fbab4")
RED = hexc("ff4d5e")
GOLD = hexc("ffc94d")
CORE = BRIGHT * 0.55 + WHITE * 0.45
IG = [hexc(x) for x in ("feda75", "fa7e1e", "d62976", "962fbf", "4f5bd5")]


# ------------------------------------------------------------------ timing
def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def seg(t, a, b):
    return clamp((t - a) / (b - a)) if b > a else float(t >= a)


def e_out(u):
    return 1 - (1 - u) ** 3


def e_in(u):
    return u ** 3


def e_inout(u):
    return 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2


def e_quint(u):
    return 16 * u ** 5 if u < 0.5 else 1 - (-2 * u + 2) ** 5 / 2


def e_back(u, s=1.6):
    u -= 1
    return 1 + (s + 1) * u ** 3 + s * u ** 2


def lerp(a, b, u):
    return a + (b - a) * u


def pop(t, t0, d=0.5):
    """alpha, scale, y-offset for an element entering at t0."""
    u = seg(t, t0, t0 + d)
    if u <= 0:
        return 0.0, 0.86, 34.0
    return e_out(min(1, u * 1.6)), lerp(0.86, 1.0, e_back(u)), (1 - e_out(u)) * 34


# ------------------------------------------------------------------ world layout
GAP = 2200
X = [i * GAP for i in range(9)]  # scene slot centres (world units = 1080p px)
PANS = [(2.2, 2.85), (4.45, 5.15), (7.6, 8.25), (10.45, 11.15),
        (13.45, 14.15), (15.95, 16.6), (18.45, 19.15), (20.75, 21.4)]
SCENE_T = [(0, 2.85), (2.2, 5.15), (4.45, 8.25), (7.6, 11.15), (10.45, 14.15),
           (13.45, 16.6), (15.95, 19.15), (18.45, 21.4), (20.75, DUR)]


def camera(t):
    x, z = X[0], 1.0
    for i, (a, b) in enumerate(PANS):
        if t >= b:
            x = X[i + 1]
        elif t > a:
            u = (t - a) / (b - a)
            x = lerp(X[i], X[i + 1], e_quint(u))
            z = 1 - 0.075 * math.sin(math.pi * u)
            break
        else:
            break
    return x, 0.0, z


# ------------------------------------------------------------------ paths
def bez(p0, p1, p2, p3, n=48):
    p0, p1, p2, p3 = (np.asarray(p, float) for p in (p0, p1, p2, p3))
    t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3


def rpath(pts, r=44, n=14):
    """Polyline with rounded corners."""
    P = [np.asarray(p, float) for p in pts]
    out = [P[0]]
    for i in range(1, len(P) - 1):
        a, b, c = P[i - 1], P[i], P[i + 1]
        d1, d2 = np.linalg.norm(b - a), np.linalg.norm(c - b)
        rr = min(r, d1 / 2, d2 / 2)
        p1 = b + (a - b) / d1 * rr
        p2 = b + (c - b) / d2 * rr
        t = np.linspace(0, 1, n)[:, None]
        out.extend(list((1 - t) ** 2 * p1 + 2 * (1 - t) * t * b + t * t * p2))
    out.append(P[-1])
    return np.array(out)


def cat(*parts):
    out = [np.asarray(parts[0], float)]
    for p in parts[1:]:
        out.append(np.asarray(p, float)[1:])
    return np.concatenate(out)


def rrect_pts(cx, cy, w, h, r, n=10):
    r = max(0.0, min(r, w / 2, h / 2))
    pts = []
    for (ox, oy, a0) in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90),
                         (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n)
            pts.append((cx + ox + r * math.cos(a), cy + oy + r * math.sin(a)))
    return np.array(pts)


def rrect_loop(cx, cy, w, h, r, n=14):
    """Closed rounded-rect path that starts and ends at bottom centre (clockwise on screen)."""
    pts = rrect_pts(cx, cy, w, h, r, n)  # starts right-bottom corner going to bottom-left
    # rotate so it starts at bottom centre: insert bottom centre point
    bc = np.array([[cx, cy + h / 2]])
    # points 0..n are bottom-right corner arc ending at bottom; order runs bottom-right -> bottom-left
    k = n  # end of first arc (bottom side starts)
    loop = np.concatenate([bc, pts[k + 1:], pts[:k + 1], bc])
    return loop


class Leg:
    def __init__(self, t0, t1, pts, ease=e_inout, hold=1.4, fade=0.35):
        self.t0, self.t1, self.ease, self.hold, self.fade = t0, t1, ease, hold, fade
        self.pts = np.asarray(pts, float)
        d = np.linalg.norm(np.diff(self.pts, axis=0), axis=1)
        self.cum = np.concatenate([[0], np.cumsum(d)])
        self.L = self.cum[-1]

    def u(self, t):
        return self.ease(seg(t, self.t0, self.t1))

    def alpha(self, t):
        if t < self.t0:
            return 0.0
        return 1.0 - seg(t, self.t1 + self.hold, self.t1 + self.hold + self.fade)

    def point_at(self, u):
        L = u * self.L
        i = int(np.searchsorted(self.cum, L, "right"))
        if i >= len(self.pts):
            return self.pts[-1]
        i = max(i, 1)
        f = (L - self.cum[i - 1]) / max(1e-9, self.cum[i] - self.cum[i - 1])
        return self.pts[i - 1] + (self.pts[i] - self.pts[i - 1]) * f

    def upto(self, u):
        L = u * self.L
        i = int(np.searchsorted(self.cum, L, "right"))
        if i >= len(self.pts):
            return self.pts
        return np.concatenate([self.pts[:max(i, 1)], [self.point_at(u)]])


# ------------------------------------------------------------------ fonts / text
_FONTS = {}
FONT_FILES = {"b": "DMSans_700Bold.ttf", "r": "DMSans_400Regular.ttf", "m": "DMMono_400Regular.ttf"}


def font(kind, size):
    k = (kind, size)
    if k not in _FONTS:
        _FONTS[k] = ImageFont.truetype(os.path.join(FONT_DIR, FONT_FILES[kind]), size)
    return _FONTS[k]


def measure(txt, size, kind="b"):
    """Advance width in world units."""
    s = max(1, int(round(size)))
    return font(kind, s).getlength(txt) * size / s


# ------------------------------------------------------------------ canvas
class Cam:
    def __init__(self, x=0.0, y=0.0, z=1.0):
        self.x, self.y, self.z = x, y, z


def gradient(h, w, stops, angle_deg):
    a = math.radians(angle_deg)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    proj = xx * math.cos(a) + yy * math.sin(a)
    proj = (proj - proj.min()) / max(1e-6, proj.max() - proj.min())
    xs = np.linspace(0, 1, len(stops))
    out = np.empty((h, w, 3), np.float32)
    for ch in range(3):
        out[..., ch] = np.interp(proj, xs, [s[ch] for s in stops])
    return out


class Canvas:
    def __init__(self, W, H):
        self.W, self.H = W, H
        self.S = W / 1920.0
        self.gs = 4  # glow buffer downscale
        self.bg = self._make_bg()
        self.sp = max(4, int(round(46 * self.S)))
        self.dots = self._make_dots()
        self.cam = Cam()
        self._tcache = {}
        self._icache = {}
        logo = Image.open(LOGO_PATH).convert("RGBA")
        self.logo = np.asarray(logo).astype(np.float32) / 255.0
        portrait = Image.open(os.path.join(SITE, "public", "editorial", "fashion.jpg")).convert("RGBA")
        side = portrait.width
        mask = Image.new("L", (side, side))
        ImageDraw.Draw(mask).ellipse((0, 0, side - 1, side - 1), fill=255)
        portrait = portrait.crop((0, 0, side, side))
        portrait.putalpha(mask)
        self.portrait = np.asarray(portrait, dtype=np.float32) / 255.0
        by = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32)
        self.dither = (np.tile(by, (H // 4 + 1, W // 4 + 1))[:H, :W] / 16.0 - 0.47) / 255.0

    # -- static layers
    def _make_bg(self):
        w, h = 480, 270
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        x, y = xx / w, yy / h
        F = np.zeros((h, w, 3), np.float32)
        F[:] = INK
        g1 = np.exp(-(((x - 0.2) / 0.55) ** 2 + ((y + 0.05) / 0.55) ** 2))
        g2 = np.exp(-(((x - 0.85) / 0.55) ** 2 + ((y - 1.05) / 0.5) ** 2))
        F += hexc("0b3a33") * 0.55 * g1[..., None] + hexc("0a2e29") * 0.7 * g2[..., None]
        vig = 1 - 0.55 * (((x - 0.5) ** 2) * 1.2 + ((y - 0.5) ** 2) * 1.6)
        F *= vig[..., None]
        return cv2.resize(F, (self.W, self.H), interpolation=cv2.INTER_CUBIC)

    def _make_dots(self):
        sp = self.sp
        m = np.zeros((self.H + sp, self.W + sp), np.uint8)
        r = max(1, int(round(1.5 * self.S * 16)))
        for yy in range(sp // 2, self.H + sp, sp):
            for xx in range(sp // 2, self.W + sp, sp):
                cv2.circle(m, (xx * 16, yy * 16), r, 255, -1, cv2.LINE_AA, 4)
        return m

    # -- frame lifecycle
    def begin(self, cam):
        self.cam = cam
        ox = int((cam.x * 0.35 * self.S) % self.sp)
        d = self.dots[:self.H, ox:ox + self.W].astype(np.float32) * (0.055 / 255.0)
        F = self.bg + d[..., None] * MUTED
        self.B = F
        self.F = F.copy()
        self.G = np.zeros((self.H // self.gs + 1, self.W // self.gs + 1, 3), np.float32)
        if len(self._tcache) > 2500:
            self._tcache.clear()

    def bloom(self):
        G = self.G
        s1 = 9 * self.S / self.gs
        s2 = 38 * self.S / self.gs
        b1 = cv2.GaussianBlur(G, (0, 0), s1)
        b2 = cv2.GaussianBlur(G, (0, 0), s2)
        g = b1 * 1.0 + b2 * 0.85
        g = cv2.resize(g, (self.W, self.H), interpolation=cv2.INTER_LINEAR)
        self.F += g

    def motion_blur(self, px):
        k = int(abs(px))
        if k >= 3:
            self.F = cv2.blur(self.F, (k, 1))

    def fade_to_bg(self, u):
        if u > 0:
            self.F = lerp(self.F, self.B, u)

    def output(self):
        F = self.F + self.dither[..., None]
        return (np.clip(F, 0, 1) * 255 + 0.5).astype(np.uint8)

    # -- transforms
    def P(self, x, y):
        z = self.cam.z * self.S
        return (x - self.cam.x) * z + self.W / 2, (y - self.cam.y) * z + self.H / 2

    def Pa(self, pts):
        pts = np.asarray(pts, float)
        z = self.cam.z * self.S
        out = np.empty_like(pts)
        out[:, 0] = (pts[:, 0] - self.cam.x) * z + self.W / 2
        out[:, 1] = (pts[:, 1] - self.cam.y) * z + self.H / 2
        return out

    def L(self, v):
        return v * self.cam.z * self.S

    # -- compositing
    def _comp(self, x0, y0, m, col, a=1.0, add=False, target=None):
        T = self.F if target is None else target
        H, W = T.shape[:2]
        h, w = m.shape[:2]
        ax0, ay0 = max(x0, 0), max(y0, 0)
        ax1, ay1 = min(x0 + w, W), min(y0 + h, H)
        if ax1 <= ax0 or ay1 <= ay0 or a <= 0.002:
            return
        mm = m[ay0 - y0:ay1 - y0, ax0 - x0:ax1 - x0]
        r = T[ay0:ay1, ax0:ax1]
        c = col
        if isinstance(col, np.ndarray) and col.ndim == 3:
            c = col[ay0 - y0:ay1 - y0, ax0 - x0:ax1 - x0]
        k = (mm * a)[..., None]
        if add:
            r += c * k
        else:
            r += (c - r) * k

    def _mask(self, polys, closed=True, thick=None, scale=1.0, frame=None):
        W, H = (self.W, self.H) if frame is None else frame
        allp = np.concatenate(polys)
        pad = 3 + (int(thick) if thick else 0)
        x0 = int(math.floor(allp[:, 0].min())) - pad
        y0 = int(math.floor(allp[:, 1].min())) - pad
        x1 = int(math.ceil(allp[:, 0].max())) + pad
        y1 = int(math.ceil(allp[:, 1].max())) + pad
        x0, y0 = max(x0, -pad), max(y0, -pad)
        x1, y1 = min(x1, W + pad), min(y1, H + pad)
        if x1 <= x0 or y1 <= y0:
            return None
        m = np.zeros((y1 - y0, x1 - x0), np.uint8)
        sh = [np.round((p - [x0, y0]) * 16).astype(np.int32) for p in polys]
        if thick is None:
            cv2.fillPoly(m, sh, 255, cv2.LINE_AA, 4)
        else:
            cv2.polylines(m, sh, closed, 255, max(1, int(round(thick))), cv2.LINE_AA, 4)
        return x0, y0, m.astype(np.float32) / 255.0

    def _on_screen(self, pts, margin=200):
        p = pts
        return not (p[:, 0].max() < -margin or p[:, 0].min() > self.W + margin or
                    p[:, 1].max() < -margin or p[:, 1].min() > self.H + margin)

    # -- primitives (world coordinates)
    def poly(self, pts, col, a=1.0, add=False, grad=None):
        sp = self.Pa(pts)
        if not self._on_screen(sp):
            return
        r = self._mask([sp])
        if r is None:
            return
        x0, y0, m = r
        if grad is not None:
            stops, ang = grad
            col = gradient(m.shape[0], m.shape[1], stops, ang)
        self._comp(x0, y0, m, col, a, add)

    def rrect(self, x, y, w, h, r, col, a=1.0, grad=None):
        if w <= 0 or h <= 0:
            return
        self.poly(rrect_pts(x, y, w, h, r), col, a, grad=grad)

    def circle(self, x, y, r, col, a=1.0, grad=None):
        n = int(clamp(self.L(r) / 2, 24, 160))
        ang = np.linspace(0, 2 * math.pi, n, endpoint=False)
        pts = np.stack([x + r * np.cos(ang), y + r * np.sin(ang)], 1)
        self.poly(pts, col, a, grad=grad)

    def stroke(self, pts, width, col, a=1.0, closed=False):
        sp = self.Pa(pts)
        if len(sp) < 2 or not self._on_screen(sp):
            return
        r = self._mask([sp], closed=closed, thick=max(1.0, self.L(width)))
        if r is None:
            return
        x0, y0, m = r
        self._comp(x0, y0, m, col, a)

    def rrect_line(self, x, y, w, h, r, width, col, a=1.0):
        self.stroke(rrect_pts(x, y, w, h, r), width, col, a, closed=True)

    def ring(self, x, y, r, width, col, a=1.0):
        ang = np.linspace(0, 2 * math.pi, 90, endpoint=False)
        self.stroke(np.stack([x + r * np.cos(ang), y + r * np.sin(ang)], 1), width, col, a, closed=True)

    # glow buffer (bloom)
    def glow_stroke(self, pts, width, col, a=1.0):
        gs = self.gs
        sp = self.Pa(pts) / gs
        if len(sp) < 2:
            return
        Hg, Wg = self.G.shape[:2]
        r = self._mask([sp], closed=False, thick=max(1.0, self.L(width) / gs), frame=(Wg, Hg))
        if r is None:
            return
        x0, y0, m = r
        self._comp(x0, y0, m, col, a, add=True, target=self.G)

    def glow_dot(self, x, y, r, col, a=1.0):
        gs = self.gs
        sx, sy = self.P(x, y)
        rr = max(1.0, self.L(r) / gs)
        ang = np.linspace(0, 2 * math.pi, 40, endpoint=False)
        pts = np.stack([sx / gs + rr * np.cos(ang), sy / gs + rr * np.sin(ang)], 1)
        Hg, Wg = self.G.shape[:2]
        res = self._mask([pts], frame=(Wg, Hg))
        if res is None:
            return
        x0, y0, m = res
        self._comp(x0, y0, m, col, a, add=True, target=self.G)

    def light(self, pts, a=1.0, width=4.2):
        """The brand light line: crisp core + bloom."""
        if a <= 0 or len(pts) < 2:
            return
        self.glow_stroke(pts, width * 4.0, ACC, 0.55 * a)
        self.stroke(pts, width * 2.2, ACC, 0.35 * a)
        self.stroke(pts, width, CORE, a)

    def spark(self, x, y, a=1.0, size=1.0):
        self.glow_dot(x, y, 30 * size, ACC, 0.9 * a)
        self.glow_dot(x, y, 12 * size, WHITE, 0.6 * a)
        self.circle(x, y, 6.5 * size, WHITE, a)

    # text
    def text(self, txt, x, y, size, col, a=1.0, kind="b", anchor="mm"):
        if not txt or a <= 0.002:
            return
        px = int(round(self.L(size)))
        if px < 3:
            return
        key = (txt, kind, px, anchor)
        hit = self._tcache.get(key)
        if hit is None:
            f = font(kind, px)
            l, t, r, b = f.getbbox(txt, anchor=anchor)
            im = Image.new("L", (max(1, r - l + 2), max(1, b - t + 2)), 0)
            ImageDraw.Draw(im).text((-l + 1, -t + 1), txt, font=f, fill=255, anchor=anchor)
            hit = (l - 1, t - 1, np.asarray(im).astype(np.float32) / 255.0)
            self._tcache[key] = hit
        l, t, m = hit
        sx, sy = self.P(x, y)
        self._comp(int(round(sx)) + l, int(round(sy)) + t, m, col, a)

    def image(self, img, x, y, h, a=1.0, tint=None):
        px = int(round(self.L(h)))
        if px < 2 or a <= 0.002:
            return
        key = (id(img), px)
        im = self._icache.get(key)
        if im is None:
            w = int(round(px * img.shape[1] / img.shape[0]))
            im = cv2.resize(img, (w, px), interpolation=cv2.INTER_AREA if px < img.shape[0] else cv2.INTER_CUBIC)
            self._icache[key] = im
        sx, sy = self.P(x, y)
        x0, y0 = int(round(sx - im.shape[1] / 2)), int(round(sy - im.shape[0] / 2))
        col = im[..., :3] if tint is None else tint
        self._comp(x0, y0, im[..., 3], col, a)


# ------------------------------------------------------------------ reusable bits
def check(c, x, y, s, col, a=1.0, width=None):
    pts = [(x - 0.5 * s, y + 0.02 * s), (x - 0.15 * s, y + 0.36 * s), (x + 0.52 * s, y - 0.36 * s)]
    c.stroke(pts, width or s * 0.22, col, a)


def card(c, x, y, w, h, a=1.0, sc=1.0, r=30, fill=C2, edge=EDGE, hi=0.0):
    c.rrect(x, y, w * sc, h * sc, r * sc, fill * (1 - hi) + hexc("0f3a33") * hi, a * 0.96)
    c.rrect_line(x, y, w * sc, h * sc, r * sc, 2.0 + hi, edge * (1 - hi) + ACC * hi, a)


def wordmark(c, x, y, size, a=1.0, anchor="m"):
    w1 = measure("Collab", size)
    w2 = measure("Skool", size)
    x0 = x - (w1 + w2) / 2 if anchor == "m" else x
    c.text("Collab", x0, y, size, WHITE, a, "b", "lm")
    c.text("Skool", x0 + w1, y, size, ACC, a, "b", "lm")


def label(c, txt, x, y, a=1.0, anchor="mm", col=ACC, size=21):
    c.text(txt, x, y, size, col, a, "m", anchor)


def heading(c, t, t0, x, y, lines, size=62, anchor="mm", step=0.08, sub=None):
    for i, ln in enumerate(lines):
        al, sc, dy = pop(t, t0 + i * step)
        c.text(ln, x, y + i * size * 1.12 + dy, size * sc if anchor == "mm" else size, WHITE, al, "b", anchor)
    if sub:
        al, sc, dy = pop(t, t0 + len(lines) * step + 0.1)
        c.text(sub, x, y + len(lines) * size * 1.12 + 6 + dy, 27, MUTED, al, "r", anchor)


def finger(c, t, x, y, t_tap, t_in=0.25):
    a_in = seg(t, t_tap - t_in, t_tap - t_in + 0.15)
    a_out = 1 - seg(t, t_tap + 0.35, t_tap + 0.55)
    a = a_in * a_out
    if a <= 0:
        return
    u = e_out(seg(t, t_tap - t_in, t_tap))
    fx, fy = lerp(x + 90, x, u), lerp(y + 80, y, u)
    press = 1 - 0.18 * math.sin(math.pi * seg(t, t_tap - 0.06, t_tap + 0.12))
    rp = seg(t, t_tap, t_tap + 0.45)
    if 0 < rp < 1:
        c.ring(x, y, lerp(18, 70, e_out(rp)), 3, WHITE, 0.7 * (1 - rp))
    c.circle(fx, fy, 22 * press, WHITE, 0.82 * a)
    c.glow_dot(fx, fy, 30, WHITE, 0.25 * a)


def avatar(c, x, y, r, a=1.0):
    c.circle(x, y, r, ACC, a, grad=([DEEP, ACC, BRIGHT], -60))
    c.image(c.portrait, x, y, 1.92 * r, a)


def ig_glyph(c, x, y, s, a=1.0):
    c.rrect(x, y, s, s, 0.27 * s, IG[2], a, grad=(IG, -45))
    c.rrect_line(x, y, 0.6 * s, 0.6 * s, 0.17 * s, 0.055 * s, WHITE, a)
    c.ring(x, y, 0.15 * s, 0.055 * s, WHITE, a)
    c.circle(x + 0.17 * s, y - 0.17 * s, 0.04 * s, WHITE, a)


def glyph(c, kind, x, y, s, col, a=1.0):
    if kind == "star":
        pts = []
        for k in range(10):
            rr = s if k % 2 == 0 else 0.45 * s
            ang = math.radians(-90 + 36 * k)
            pts.append((x + rr * math.cos(ang), y + rr * math.sin(ang)))
        c.poly(pts, col, a)
    elif kind == "case":
        c.rrect(x, y + 0.15 * s, 1.75 * s, 1.15 * s, 0.22 * s, col, a)
        c.stroke([(x - 0.32 * s, y - 0.42 * s), (x - 0.32 * s, y - 0.72 * s),
                  (x + 0.32 * s, y - 0.72 * s), (x + 0.32 * s, y - 0.42 * s)], 0.16 * s, col, a)
    elif kind == "cam":
        c.rrect(x, y + 0.1 * s, 1.8 * s, 1.25 * s, 0.25 * s, col, a)
        c.rrect(x - 0.3 * s, y - 0.6 * s, 0.6 * s, 0.3 * s, 0.08 * s, col, a)
        c.circle(x, y + 0.12 * s, 0.4 * s, ACC, a)
        c.circle(x, y + 0.12 * s, 0.2 * s, col, a)


def fmt_k(v):
    return f"{v / 1000:.1f}K"


def rupees(v):
    v = int(round(v))
    s = f"{v:,}"
    return "\u20b9" + s


# ------------------------------------------------------------------ scene geometry
PX = X[2] - 330          # phone x
HEAD7_SIZE = 148
_w1 = measure("Find your ", HEAD7_SIZE)
_w2 = measure("next ", HEAD7_SIZE)
_w3 = measure("collab.", HEAD7_SIZE)
H7_X0 = X[7] - (_w1 + _w2 + _w3) / 2

LEGS = [
    # S0 logo underline
    Leg(0.35, 0.95, [(X[0] - 340, 70), (X[0] + 340, 70)], ease=e_out, hold=1.55),
    Leg(2.05, 2.9, bez((X[0] + 340, 70), (X[0] + 900, 70), (X[1] - 1250, 250), (X[1] - 760, 250)), hold=0.6),
    # S1 roles: trace to the influencer card, then loop around it
    Leg(2.9, 3.3, bez((X[1] - 760, 250), (X[1] - 650, 250), (X[1] - 560, 214), (X[1] - 520, 214), 24), ease=e_out, hold=0.0, fade=0.6),
    Leg(3.3, 4.0, rrect_loop(X[1] - 520, 30, 472, 368, 42), hold=0.6),
    Leg(4.3, 5.2, cat(rpath([(X[1] - 520, 214), (X[1] - 520, 262), (X[1] + 760, 262)], 40),
                      bez((X[1] + 760, 262), (X[1] + 1300, 262), (X[2] - 1150, 420), (X[2] - 760, 420))), hold=0.5),
    # S2 phone: focus line under the number field, then under the OTP boxes
    Leg(5.2, 5.85, rpath([(X[2] - 760, 420), (X[2] - 620, 420), (X[2] - 620, -106), (PX + 150, -106)], 46), hold=0.75),
    Leg(6.65, 7.0, rpath([(PX + 150, -106), (PX + 225, -106), (PX + 225, 150), (PX - 140, 150)], 40), hold=0.55),
    Leg(7.6, 8.45, cat(rpath([(PX - 140, 150), (X[2] - 620, 150), (X[2] - 620, 470), (X[2] + 700, 470)], 46),
                       bez((X[2] + 700, 470), (X[2] + 1300, 470), (X[3] - 900, 120), (X[3] - 640, 40)),
                       bez((X[3] - 640, 40), (X[3] - 560, 0), (X[3] - 480, -40), (X[3] - 405, -40), 16)), hold=0.3),
    # S3 Instagram bridge
    Leg(8.5, 9.05, bez((X[3] - 405, -40), (X[3] - 200, -265), (X[3] + 200, -265), (X[3] + 405, -40), 64), hold=1.3),
    Leg(10.45, 11.25, bez((X[3] + 405, -40), (X[3] + 720, -40), (X[4] - 1300, 290), (X[4] - 760, 290)), hold=0.5),
    # S4 brand campaign -> creator match
    Leg(11.3, 11.95, rpath([(X[4] - 760, 290), (X[4] - 40, 290), (X[4] - 40, 20)], 50), hold=1.2),
    Leg(12.3, 12.6, [(X[4] - 40, 20), (X[4] + 220, 20)], ease=e_out, hold=0.9),
    Leg(13.45, 14.25, cat([(X[4] + 220, 20), (X[4] + 760, 20)],
                          bez((X[4] + 760, 20), (X[4] + 1250, 20), (X[5] - 1250, 300), (X[5] - 760, 300))), hold=0.3),
    # S5 shoot timeline
    Leg(14.25, 15.75, [(X[5] - 760, 300), (X[5] + 760, 300)], ease=lambda u: u * u * (3 - 2 * u), hold=0.4),
    Leg(15.95, 16.75, bez((X[5] + 760, 300), (X[5] + 1300, 300), (X[6] - 1200, 300), (X[6] - 700, 300)), hold=0.2),
    # S6 payment rail
    Leg(16.75, 17.85, [(X[6] - 700, 300), (X[6] + 420, 300)], ease=e_inout, hold=0.75),
    Leg(18.45, 19.25, bez((X[6] + 420, 300), (X[6] + 1100, 300), (H7_X0 - 700, 95), (H7_X0 - 50, 95)), hold=0.1),
    # S7 headline underline
    Leg(19.25, 19.95, [(H7_X0 - 50, 95), (H7_X0 + _w1 + _w2 + _w3 + 30, 95)], ease=e_out, hold=0.9),
    Leg(20.75, 21.45, bez((H7_X0 + _w1 + _w2 + _w3 + 30, 95), (X[7] + 1200, 95),
                          (X[8] - 900, 112), (X[8] - 270, 112)), hold=0.1),
    # S8 end card
    Leg(21.45, 21.95, [(X[8] - 270, 112), (X[8] + 270, 112)], ease=e_out, hold=9.0),
]

# Sound cue sheet, consumed by audio.py
CUES = {
    "whoosh": [a for a, b in PANS] + [0.3],
    "impact": [0.95, 19.4, 21.5],
    "pop": [1.3, 2.85, 2.95, 3.05, 5.3, 8.2, 9.4, 9.5, 9.6, 11.3, 11.4, 14.3, 16.8, 19.15, 19.27, 21.95, 22.15],
    "select": [4.0],
    "type": [5.9 + i * 0.06 for i in range(10)] + [7.0 + i * 0.06 for i in range(6)],
    "tap": [6.55, 12.15],
    "chime": [7.38, 9.1, 12.65],
    "rec": [14.35],
    "tick": [14.25 + 1.5 * (k / 3) for k in range(4)],
    "coin": [17.05 + i * 0.055 for i in range(14)],
    "cash": [18.0],
    "riser": [(18.55, 19.4), (20.8, 21.5)],
}


# ------------------------------------------------------------------ scenes
def scene0(c, t):
    x = X[0]
    al, sc, dy = pop(t, 0.95, 0.6)
    c.image(c.logo, x, -150 + dy, 150 * sc, al)
    a2, sc2, dy2 = pop(t, 1.02, 0.6)
    wordmark(c, x, -10 + dy2, 104 * sc2, a2)
    a3 = seg(t, 1.3, 1.7)
    label(c, "INFLUENCERS  \u00b7  BRANDS  \u00b7  VIDEOGRAPHERS", x, 140, a3, size=22, col=MUTED)
    b = seg(t, 0.95, 1.6)
    if 0 < b < 1:
        c.glow_dot(x, 70, lerp(60, 520, e_out(b)), ACC, 0.6 * (1 - b))


ROLES = [("Influencer", "Apply to brand campaigns.", "star"),
         ("Brand", "Post a brief. Hire creators.", "case"),
         ("Videographer", "Get booked for the shoot.", "cam")]


def scene1(c, t):
    x = X[1]
    label(c, "01  \u00b7  PICK YOUR ROLE", x, -330, seg(t, 2.6, 2.9))
    heading(c, t, 2.7, x, -262, ["Choose your role."], 62)
    sel = e_out(seg(t, 4.0, 4.3))
    for i, (name, desc, g) in enumerate(ROLES):
        cx, cy = x + (i - 1) * 520, 30
        al, sc, dy = pop(t, 2.85 + i * 0.1)
        if i != 0:
            al *= 1 - 0.55 * sel
        hi = sel if i == 0 else 0.0
        cy += dy
        card(c, cx, cy, 440, 330, al, sc, 32, hi=hi)
        c.circle(cx, cy - 70 * sc, 46 * sc, ACC, al)
        glyph(c, g, cx, cy - 70 * sc, 22 * sc, INK, al)
        c.text(name, cx, cy + 22 * sc, 40 * sc, WHITE, al, "b")
        c.text(desc, cx, cy + 74 * sc, 22 * sc, MUTED, al, "r")
        if i == 0 and sel > 0:
            bs = e_back(seg(t, 4.0, 4.35))
            c.circle(cx + 182, cy - 128, 24 * bs, ACC, sel)
            check(c, cx + 182, cy - 128, 22 * bs, INK, sel)
            c.glow_dot(cx, cy, 260, ACC, 0.18 * sel)


def scene2(c, t):
    x = X[2]
    al, sc, dy = pop(t, 5.05, 0.6)
    py = dy * 2
    # phone body
    c.glow_dot(PX, py, 330, ACC, 0.07 * al)
    c.rrect(PX, py, 392, 802, 60, hexc("1b3a35"), al)
    c.rrect(PX, py, 368, 778, 48, hexc("061614"), al)
    c.rrect(PX, py - 360, 104, 26, 13, hexc("000000"), al)
    wordmark(c, PX, py - 300, 26, al)
    c.text("Verify your number", PX, py - 232, 30, WHITE, al, "b")
    c.text("Verify with an OTP", PX, py - 196, 19, MUTED, al, "r")
    # number field
    c.rrect(PX, py - 150, 300, 64, 16, C3, al)
    c.rrect_line(PX, py - 150, 300, 64, 16, 2, EDGE, al)
    digits = "98XXXXXXXX"
    n = int(clamp((t - 5.9) / 0.06 + 1, 0, 10)) if t >= 5.9 else 0
    typed = digits[:n]
    shown = typed[:5] + (" " + typed[5:] if n > 5 else "")
    c.text("+91", PX - 128, py - 150, 26, MUTED, al, "m", "lm")
    c.text(shown, PX - 70, py - 150, 26, WHITE, al, "m", "lm")
    if t < 6.6 and int(t * 2.5) % 2 == 0 and al > 0.5:
        cw = measure(shown, 26, "m") if shown else 0
        c.rrect(PX - 66 + cw, py - 150, 3, 30, 1, ACC, al)
    # send otp
    press = 1 - 0.05 * math.sin(math.pi * seg(t, 6.5, 6.7))
    c.rrect(PX, py - 62, 300 * press, 62 * press, 31, ACC, al)
    c.text("Send OTP", PX, py - 62, 26 * press, INK, al, "b")
    # otp boxes
    ao = e_out(seg(t, 6.6, 6.9))
    c.text("Enter OTP", PX, py + 40, 21, MUTED, al * ao, "r")
    for i in range(6):
        bx = PX + (i - 2.5) * 50
        filled = t >= 7.0 + i * 0.06
        ba, bsc, bdy = pop(t, 6.62 + i * 0.03, 0.35)
        c.rrect(bx, py + 110 + bdy, 42 * bsc, 56 * bsc, 11, C3, al * ba)
        c.rrect_line(bx, py + 110 + bdy, 42 * bsc, 56 * bsc, 11, 2, ACC if filled else EDGE, al * ba)
        if filled:
            fa, fsc, _ = pop(t, 7.0 + i * 0.06, 0.25)
            c.text(str(i + 1), bx, py + 110, 30 * fsc, WHITE, al * fa, "b")
    # verified
    va, vsc, vdy = pop(t, 7.38, 0.45)
    c.rrect(PX, py + 230 + vdy, 250 * vsc, 56 * vsc, 28, ACC, 0.16 * va)
    c.rrect_line(PX, py + 230 + vdy, 250 * vsc, 56 * vsc, 28, 2, ACC, va)
    check(c, PX - 88, py + 230 + vdy, 18 * vsc, ACC, va)
    c.text("Number verified", PX + 14, py + 230 + vdy, 22 * vsc, WHITE, va, "b")
    if va > 0:
        c.glow_dot(PX, py + 230, 130, ACC, 0.25 * (1 - seg(t, 7.45, 8.0)))
    finger(c, t, PX, py - 62, 6.55)
    # copy
    tx = x + 80
    label(c, "02  \u00b7  VERIFY", tx, -150, seg(t, 5.25, 5.5), anchor="lm")
    heading(c, t, 5.3, tx, -82, ["Sign up with your", "mobile number."], 66, anchor="lm",
            sub="Enter the OTP to continue.")


def scene3(c, t):
    x = X[3]
    label(c, "03  \u00b7  CONNECT INSTAGRAM", x, -410, seg(t, 8.05, 8.35))
    heading(c, t, 8.1, x, -345, ["Connect a professional account."], 60)
    al, sc, dy = pop(t, 8.2)
    ax, ix = x - 520, x + 520
    c.glow_dot(ax, -40, 170, ACC, 0.12 * al)
    avatar(c, ax, -40 + dy, 105 * sc, al)
    c.text("Example creator", ax, 102 + dy, 27, WHITE, al, "b")
    c.text("Example only", ax, 138 + dy, 21, MUTED, al, "r")
    al2, sc2, dy2 = pop(t, 8.3)
    ig_glyph(c, ix, -40 + dy2, 200 * sc2, al2)
    c.text("Instagram", ix, 102 + dy2, 27, WHITE, al2, "b")
    c.text("Creator or Business", ix, 138 + dy2, 21, MUTED, al2, "r")
    # status chip
    conn = seg(t, 9.05, 9.15)
    a_wait = seg(t, 8.6, 8.8) * (1 - conn)
    if a_wait > 0:
        dots = "." * (1 + int((t - 8.6) * 6) % 3)
        c.text("Connecting" + dots, x - 64, -60, 23, MUTED, a_wait, "r", "lm")
    ca, csc, _ = pop(t, 9.08, 0.45)
    c.rrect(x, -60, 230 * csc, 54 * csc, 27, ACC, ca)
    check(c, x - 72, -60, 17 * csc, INK, ca)
    c.text("Connected", x + 14, -60, 23 * csc, INK, ca, "b")
    # pulses along the bridge
    leg = LEGS[8]
    for k in range(3):
        u = seg(t, 9.05 + k * 0.22, 9.65 + k * 0.22)
        if 0 < u < 1:
            p = leg.point_at(1 - u)
            c.spark(p[0], p[1], math.sin(math.pi * u), 0.8)
    # stats
    stats = [("FOLLOWERS", 12400, fmt_k), ("AVG. REACH", 48200, fmt_k), ("ENGAGEMENT", 4.8, lambda v: f"{v:.1f}%")]
    for i, (lab, val, f) in enumerate(stats):
        sx = x + (i - 1) * 440
        sa, ssc, sdy = pop(t, 9.35 + i * 0.1)
        card(c, sx, 268 + sdy, 380, 150, sa, ssc, 26)
        label(c, lab, sx, 228 + sdy, sa, col=MUTED, size=19)
        u = e_out(seg(t, 9.45 + i * 0.1, 10.35))
        c.text(f(val * u), sx, 288 + sdy, 54 * ssc, WHITE, sa, "b")


def scene4(c, t):
    x = X[4]
    label(c, "04  \u00b7  GET CAMPAIGNS", x, -410, seg(t, 11.15, 11.4))
    heading(c, t, 11.2, x, -345, ["Brands post. Creators apply."], 60)
    # campaign card
    cx, cy = x - 400, 20
    al, sc, dy = pop(t, 11.3)
    cy += dy
    card(c, cx, cy, 600, 440, al, sc, 32)
    x0 = cx - 255
    c.circle(x0 + 30, cy - 160, 30, GOLD, al)
    c.text("N", x0 + 30, cy - 160, 30, INK, al, "b")
    c.text("Nimbu Caf\u00e9", x0 + 78, cy - 172, 28, WHITE, al, "b", "lm")
    c.text("Paid campaign  \u00b7  Mumbai", x0 + 78, cy - 140, 20, MUTED, al, "r", "lm")
    c.text("Summer menu Reel", x0, cy - 66, 42, WHITE, al, "b", "lm")
    for j, (k, v) in enumerate((("BUDGET", rupees(8000)), ("CREATORS", "3"), ("APPLY BY", "Fri"))):
        mx = x0 + j * 190
        c.text(k, mx, cy + 0, 18, MUTED, al, "m", "lm")
        c.text(v, mx, cy + 42, 34, WHITE, al, "b", "lm")
    c.rrect(x0 + 90, cy + 150, 180, 46, 23, C3, al)
    c.text("Food \u00b7 Lifestyle", x0 + 90, cy + 150, 19, MUTED, al, "r")
    applied = t >= 12.2
    press = 1 - 0.06 * math.sin(math.pi * seg(t, 12.1, 12.3))
    bx, by = cx + 150, cy + 150
    if applied:
        c.rrect(bx, by, 200 * press, 64 * press, 32, ACC, 0.18 * al)
        c.rrect_line(bx, by, 200 * press, 64 * press, 32, 2, ACC, al)
        check(c, bx - 52, by, 16, ACC, al)
        c.text("Applied", bx + 14, by, 26, WHITE, al, "b")
    else:
        c.rrect(bx, by, 200 * press, 64 * press, 32, ACC, al)
        c.text("Apply", bx, by, 27 * press, INK, al, "b")
    finger(c, t, bx, by, 12.15)
    # creator card
    kx, ky = x + 430, 20
    al2, sc2, dy2 = pop(t, 11.4)
    ky += dy2
    card(c, kx, ky, 420, 440, al2, sc2, 32)
    avatar(c, kx, ky - 105, 72 * sc2, al2)
    c.text("Example creator", kx, ky + 8, 29, WHITE, al2, "b")
    c.text("Lifestyle creator  \u00b7  Mumbai", kx, ky + 46, 20, MUTED, al2, "r")
    c.text("Sample insights", kx, ky + 96, 19, WHITE, al2 * 0.85, "m")
    c.rrect(kx, ky + 160, 310, 48, 24, ACC, 0.14 * al2)
    ig_glyph(c, kx - 122, ky + 160, 26, al2)
    c.text("Instagram connected", kx + 18, ky + 160, 19, SOFT, al2, "b")
    # match badge
    ma, msc, _ = pop(t, 12.62, 0.45)
    if ma > 0:
        b = seg(t, 12.62, 13.2)
        if b < 1:
            for k in range(10):
                ang = 2 * math.pi * k / 10
                rr = lerp(40, 170, e_out(b))
                c.circle(x + 90 + rr * math.cos(ang), 20 + rr * math.sin(ang), 5 * (1 - b), BRIGHT, 1 - b)
        c.rrect(x + 90, 20, 160 * msc, 54 * msc, 27, ACC, ma)
        c.text("Matched", x + 90, 20, 24 * msc, INK, ma, "b")
        c.glow_dot(x + 90, 20, 120, ACC, 0.12 * ma * (1 - 0.6 * seg(t, 12.7, 13.3)))


def scene5(c, t):
    x = X[5]
    vx, vy = x - 330, -60
    al, sc, dy = pop(t, 14.2, 0.6)
    vy += dy
    w, h = 660 * sc, 400 * sc
    c.rrect(vx, vy, w, h, 22, C2, al, grad=([hexc("0c2b27"), hexc("12443c"), hexc("0a201d")], -30))
    # subject
    c.glow_dot(vx + 30, vy - 10, 160, ACC, 0.12 * al)
    c.ring(vx + 30, vy - 20, 118 * sc, 8 * sc, SOFT, 0.18 * al)  # ring light
    c.circle(vx + 30, vy - 46 * sc, 46 * sc, SOFT, 0.9 * al)
    c.rrect(vx + 30, vy + 60 * sc, 150 * sc, 92 * sc, 46 * sc, SOFT, 0.9 * al)
    # brackets
    bl = 48 * sc
    for sx_, sy_ in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        px_, py_ = vx + sx_ * (w / 2 - 24), vy + sy_ * (h / 2 - 24)
        c.stroke([(px_, py_ - sy_ * bl), (px_, py_), (px_ - sx_ * bl, py_)], 4, WHITE, al)
    rec = t >= 14.35
    if rec and int(t * 2) % 2 == 0:
        c.circle(vx - w / 2 + 60, vy - h / 2 + 62, 9, RED, al)
    c.text("REC" if rec else "STBY", vx - w / 2 + 80, vy - h / 2 + 62, 20, WHITE, al, "m", "lm")
    el = max(0.0, t - 14.35)
    tc = f"00:00:{int(el):02d}:{int((el % 1) * 25):02d}"
    c.text(tc, vx + w / 2 - 50, vy - h / 2 + 62, 20, WHITE, al, "m", "rm")
    c.text("4K  \u00b7  60 FPS", vx - w / 2 + 50, vy + h / 2 - 50, 18, WHITE, 0.75 * al, "m", "lm")
    fpulse = 1 + 0.05 * math.sin(t * 9)
    c.rrect_line(vx + 30, vy - 20, 190 * fpulse, 210 * fpulse, 10, 2.5, ACC, al * seg(t, 14.6, 14.8))
    # copy
    tx = x + 110
    label(c, "05  \u00b7  SHOOT", tx, -170, seg(t, 14.3, 14.55), anchor="lm")
    heading(c, t, 14.35, tx, -102, ["Videographers get", "booked for the shoot."], 58, anchor="lm",
            sub="Brief, shoot, edit, deliver. One place.")
    # timeline nodes ride on the light line
    leg = LEGS[13]
    hx = leg.point_at(leg.u(t))[0] if t >= leg.t0 else -1e9
    for k, name in enumerate(("Brief", "Shoot", "Edit", "Deliver")):
        nx = x - 560 + k * (1120 / 3)
        lit = hx >= nx - 2
        na = al * seg(t, 14.2 + k * 0.05, 14.5 + k * 0.05)
        c.circle(nx, 300, 16, ACC if lit else C3, na)
        c.ring(nx, 300, 16, 2.5, ACC if lit else EDGE, na)
        if lit:
            c.glow_dot(nx, 300, 46, ACC, 0.6 * na)
            check(c, nx, 300, 13, INK, na)
        c.text(name, nx, 350, 24, WHITE if lit else MUTED, na, "b")


COIN_N = 14


def scene6(c, t):
    x = X[6]
    label(c, "06  \u00b7  GET PAID", x, -415, seg(t, 16.7, 16.95))
    heading(c, t, 16.75, x, -350, ["Deliver. Get paid."], 62)
    wy = -20
    al, sc, dy = pop(t, 16.85)
    wy += dy
    card(c, x, wy, 660, 380, al, sc, 36)
    c.glow_dot(x, wy, 260, ACC, 0.1 * al)
    x0 = x - 280
    c.text("WALLET", x0, wy - 140, 19, MUTED, al, "m", "lm")
    c.rrect_line(x + 250, wy - 140, 54, 40, 10, 3, ACC, al)
    c.circle(x + 262, wy - 140, 5, ACC, al)
    c.text("Available balance", x0, wy - 96, 24, MUTED, al, "r", "lm")
    u = e_out(seg(t, 17.05, 17.95))
    c.text(rupees(8000 * u), x0, wy - 10, 98, WHITE, al, "b", "lm")
    c.rrect(x, wy + 82, 560, 2, 1, EDGE, al)
    c.text("Nimbu Caf\u00e9  \u00b7  Summer menu Reel", x0, wy + 130, 22, MUTED, al, "r", "lm")
    c.text("+" + rupees(8000), x + 280, wy + 130, 28, ACC, al * seg(t, 17.9, 18.1), "b", "rm")
    # coins fly from the rail into the balance
    leg = LEGS[15]
    for i in range(COIN_N):
        ts = 16.85 + i * 0.07
        cu = seg(t, ts, ts + 0.5)
        if 0 < cu < 1:
            p0 = leg.point_at(leg.u(ts))
            p1 = np.array([x0 + 150, wy - 10])
            mid = (p0 + p1) / 2 + np.array([0, -220])
            e = e_inout(cu)
            p = (1 - e) ** 2 * p0 + 2 * (1 - e) * e * mid + e * e * p1
            ca = math.sin(math.pi * cu) ** 0.5
            c.glow_dot(p[0], p[1], 34, GOLD, 0.35 * ca)
            c.circle(p[0], p[1], 15, GOLD, ca)
            c.ring(p[0], p[1], 9, 2.5, hexc("b8860b"), ca)
    # toast
    ta, tsc, tdy = pop(t, 18.0, 0.45)
    c.rrect(x + 220, wy - 238 + tdy, 330 * tsc, 64 * tsc, 32, ACC, ta)
    check(c, x + 92, wy - 238 + tdy, 18 * tsc, INK, ta)
    c.text(rupees(8000) + " credited", x + 236, wy - 238 + tdy, 25 * tsc, INK, ta, "b")


def scene7(c, t):
    y = -30
    xs = [H7_X0, H7_X0 + _w1, H7_X0 + _w1 + _w2]
    words = [("Find your", WHITE, 19.1), ("next", WHITE, 19.22), ("collab.", ACC, 19.38)]
    for (wd, col, t0), wx in zip(words, xs):
        al, sc, dy = pop(t, t0, 0.55)
        c.text(wd, wx, y + dy * 1.5, HEAD7_SIZE, col, al, "b", "lm")
    if t >= 19.38:
        b = seg(t, 19.38, 20.0)
        c.glow_dot(xs[2] + _w3 / 2, y, lerp(80, 360, e_out(b)), ACC, 0.35 * (1 - b))
    a = seg(t, 19.95, 20.3)
    c.text("One app for creators, brands and videographers.", X[7], 178, 32, MUTED, a, "r")


def scene8(c, t):
    x = X[8]
    al, sc, dy = pop(t, 21.35, 0.6)
    c.glow_dot(x, -170, 220, ACC, 0.16 * al)
    c.image(c.logo, x, -175 + dy, 170 * sc, al)
    a2, sc2, dy2 = pop(t, 21.45, 0.6)
    wordmark(c, x, 22 + dy2, 104 * sc2, a2)
    a3 = seg(t, 21.85, 22.15)
    c.text("collabskool.com", x, 172, 30, WHITE, a3, "m")
    pa, psc, pdy = pop(t, 22.0, 0.5)
    c.rrect(x, 272 + pdy, 420 * psc, 80 * psc, 40, WHITE, pa)
    tri = [(x - 176 * psc, 272 + pdy - 18 * psc), (x - 176 * psc, 272 + pdy + 18 * psc), (x - 146 * psc, 272 + pdy)]
    c.poly(tri, ACC, pa)
    c.text("Get CollabSkool", x + 26 * psc, 272 + pdy, 28 * psc, INK, pa, "b")
    a4 = seg(t, 22.25, 22.6)
    label(c, "GOOGLE PLAY  \u00b7  APP STORE", x, 362, a4, col=MUTED, size=20)


SCENES = [scene0, scene1, scene2, scene3, scene4, scene5, scene6, scene7, scene8]

STEPS = ["Pick role", "Verify", "Connect Instagram", "Get campaigns", "Shoot", "Get paid"]
STEP_T = [2.5, 4.8, 7.9, 10.8, 13.8, 16.3]


def hud(c, t):
    a = seg(t, 2.7, 3.1) * (1 - seg(t, 18.7, 19.1))
    if a <= 0:
        return
    saved = c.cam
    c.cam = Cam(0, 0, 1)
    active = max([i for i, st in enumerate(STEP_T) if t >= st] or [0])
    size = 19
    widths = [44 + measure(s, size, "b") + 18 for s in STEPS]
    gap = 34
    total = sum(widths) + gap * (len(STEPS) - 1)
    xx = -total / 2
    y = 482
    c.rrect(0, y, total + 40, 58, 29, INK, 0.72 * a)
    c.rrect_line(0, y, total + 40, 58, 29, 1.5, EDGE, 0.8 * a)
    for i, (s, w) in enumerate(zip(STEPS, widths)):
        cx = xx + 16
        if i == active:
            c.rrect(xx + w / 2, y, w, 40, 20, ACC, 0.18 * a)
        done = i < active
        if i <= active:
            c.circle(cx, y, 12, ACC, a)
            if done:
                check(c, cx, y, 11, INK, a)
            else:
                c.text(str(i + 1), cx, y, 14, INK, a, "b")
        else:
            c.ring(cx, y, 12, 1.8, MUTED, 0.6 * a)
            c.text(str(i + 1), cx, y, 14, MUTED, 0.6 * a, "b")
        c.text(s, cx + 22, y, size, WHITE if i <= active else MUTED, a * (1 if i <= active else 0.6), "b", "lm")
        if i < len(STEPS) - 1:
            lx = xx + w
            c.rrect(lx + gap / 2, y, gap - 12, 2, 1, ACC if done else EDGE, a)
        xx += w + gap
    c.cam = saved


# ------------------------------------------------------------------ frame
def render_frame(c, t):
    cx, cy, cz = camera(t)
    c.begin(Cam(cx, cy, cz))
    # light line first, so objects sit on top of it and it can pass "behind" cards
    head = None
    for leg in LEGS:
        if t < leg.t0:
            continue
        a = leg.alpha(t)
        u = leg.u(t)
        if a > 0:
            c.light(leg.upto(u), a)
        if leg.t0 <= t <= leg.t1 + 0.04:
            head = leg.point_at(u)
    for i, f in enumerate(SCENES):
        a, b = SCENE_T[i]
        if a - 0.3 <= t <= b + 0.3 and abs(cx - X[i]) < GAP * 1.05:
            f(c, t)
    if head is not None:
        c.spark(head[0], head[1], 1.0, 1.0)
        c.glow_dot(head[0], head[1], 160, ACC, 0.06)
    c.bloom()
    nx, _, nz = camera(min(DUR, t + 1 / FPS))
    c.motion_blur((nx - cx) * c.S * cz * 0.9)
    hud(c, t)
    c.cam = Cam(0, 0, 1)
    label(c, "SAMPLE CAMPAIGN", 880, -474, seg(t, 7.8, 8.1) * (1 - seg(t, 18.8, 19.1)), anchor="rm", size=23, col=MUTED)
    c.fade_to_bg(e_inout(seg(t, DUR - 0.5, DUR)))
    return c.output()


# ------------------------------------------------------------------ cli
def encode(width, frames, out, crf):
    H = width * 9 // 16
    c = Canvas(width, H)
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{width}x{H}",
           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-threads", "4", "-preset", "medium", "-crf", str(crf),
           "-pix_fmt", "yuv420p", "-tune", "animation", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in frames:
        p.stdin.write(render_frame(c, f / FPS).tobytes())
    p.stdin.close()
    if p.wait() != 0:
        raise SystemExit("ffmpeg failed")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--width", type=int, default=1920)
    ap.add_argument("--still", type=float, nargs="*")
    ap.add_argument("--sheet", action="store_true")
    ap.add_argument("--preview", action="store_true")
    ap.add_argument("--range", type=int, nargs=2, help="frame range [a, b)")
    ap.add_argument("--out", default=os.path.join(HERE, "out", "film.mp4"))
    ap.add_argument("--crf", type=int, default=16)
    a = ap.parse_args()
    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    if a.still is not None:
        c = Canvas(a.width, a.width * 9 // 16)
        for s in a.still:
            img = render_frame(c, s)
            p = os.path.join(os.path.dirname(a.out), f"still_{s:05.2f}.png")
            Image.fromarray(img).save(p)
            print(p)
        return
    if a.sheet:
        times = [0.8, 1.8, 3.6, 4.3, 6.3, 7.8, 8.9, 10.2, 12.3, 12.9, 14.9, 15.7, 17.4, 18.3, 20.2, 22.8]
        c = Canvas(a.width, a.width * 9 // 16)
        tiles = [render_frame(c, s) for s in times]
        rows = [np.concatenate(tiles[i:i + 4], 1) for i in range(0, len(tiles), 4)]
        p = os.path.join(os.path.dirname(a.out), "sheet.png")
        Image.fromarray(np.concatenate(rows, 0)).save(p)
        print(p)
        return
    rng = range(*a.range) if a.range else range(NFRAMES)
    if a.preview:
        encode(480, rng, a.out.replace(".mp4", "_preview.mp4"), 23)
    else:
        encode(a.width, rng, a.out, a.crf)


if __name__ == "__main__":
    main()
