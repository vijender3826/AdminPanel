#!/usr/bin/env python3
"""Render the 4K60 master in parallel, add the score, and write the web encodes.

  python build.py            # -> out/collabskool-film-2160p60-master.mp4
                             #    ../public/video/collabskool-film-{1080,2160}.mp4 + poster
"""
import os
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor

from render import HERE, NFRAMES, SITE

OUT = os.path.join(HERE, "out")
WEB = os.path.join(SITE, "public", "video")
W = 3840
JOBS = int(os.environ.get("JOBS", 3))  # 4K encoders need ~2 GB RAM each


def run(cmd):
    print(" ".join(cmd), flush=True)
    subprocess.run(cmd, check=True)


def part(args):
    i, a, b = args
    out = os.path.join(OUT, f"part{i:02d}.mp4")
    subprocess.run([sys.executable, os.path.join(HERE, "render.py"), "--width", str(W), "--range", str(a), str(b),
                    "--out", out, "--crf", "12"], check=True)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(WEB, exist_ok=True)
    n = JOBS * 2
    step = -(-NFRAMES // n)
    jobs = [(i, i * step, min(NFRAMES, (i + 1) * step)) for i in range(n) if i * step < NFRAMES]
    with ProcessPoolExecutor(JOBS) as ex:
        parts = list(ex.map(part, jobs))
    lst = os.path.join(OUT, "parts.txt")
    with open(lst, "w") as f:
        for p in parts:
            f.write(f"file '{os.path.basename(p)}'\n")
    video = os.path.join(OUT, "video-2160p.mp4")
    run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", video])
    wav = os.path.join(OUT, "film.wav")
    run([sys.executable, os.path.join(HERE, "audio.py"), wav])
    aud = ["-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k", "-ar", "48000"]
    master = os.path.join(OUT, "collabskool-film-2160p60-master.mp4")
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", video, "-i", wav, "-map", "0:v", "-map", "1:a",
         "-c:v", "copy", *aud, "-shortest", "-movflags", "+faststart", master])
    # web encodes (re-encoded from the high-quality master)
    common = ["-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-pix_fmt", "yuv420p", "-profile:v", "high",
              "-movflags", "+faststart", "-c:a", "aac", "-b:a", "128k"]
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", master, "-vf", "scale=1920:1080:flags=lanczos", "-crf", "21",
         "-maxrate", "9M", "-bufsize", "18M", *common, os.path.join(WEB, "collabskool-film-1080.mp4")])
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", master, "-crf", "23", "-maxrate", "24M", "-bufsize", "48M",
         *common, os.path.join(WEB, "collabskool-film-2160.mp4")])
    run(["ffmpeg", "-y", "-loglevel", "error", "-ss", "22.6", "-i", master, "-frames:v", "1",
         "-vf", "scale=1920:1080:flags=lanczos", "-q:v", "3", os.path.join(WEB, "collabskool-film-poster.jpg")])
    for p in parts:
        os.remove(p)
    for f in sorted(os.listdir(WEB)):
        print(f, round(os.path.getsize(os.path.join(WEB, f)) / 1e6, 2), "MB")


if __name__ == "__main__":
    main()
