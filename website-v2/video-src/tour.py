"""Build the on-demand web tour. The original 4K master workflow stays in build.py."""
import os
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "out"
WEB = HERE.parent / "public" / "video"

def run(*args):
    subprocess.run(args, cwd=HERE, check=True)

if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    source = OUT / "tour.mp4"
    audio = OUT / "tour.wav"
    if "--encode-only" not in sys.argv:
        os.environ["FILM_FPS"] = "30"
        run(sys.executable, "render.py", "--width", "1920", "--crf", "16", "--out", source)
    run(sys.executable, "audio.py", audio)
    for height in (540, 1080):
        run("ffmpeg", "-y", "-loglevel", "error", "-i", source, "-i", audio,
            "-vf", f"scale=-2:{height}:flags=lanczos", "-c:v", "libx264", "-preset", "medium",
            "-crf", "22", "-tune", "animation", "-pix_fmt", "yuv420p",
            "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac",
            "-b:a", "96k", "-shortest", "-movflags", "+faststart", WEB / f"tour-{height}.mp4")
    run("ffmpeg", "-y", "-loglevel", "error", "-ss", "12.9", "-i", source, "-frames:v", "1",
        "-vf", "scale=960:540", "-q:v", "3", WEB / "tour.jpg")
