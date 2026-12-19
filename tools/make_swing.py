"""
Turn a swing video into the scroll-scrubbed frame sequence the site uses.

    pip install "rembg[cpu]" pillow
    python tools/make_swing.py swing.mp4 --start 1.20 --end 3.10 --impact 2.35 --frames 72

- start / end / impact are seconds in the source video (address, finish, and the moment the club hits the ball).
- The video should be the same framing as assets/hero-bg.jpg (same camera, golfer on the tee).
  It is scaled to 2240 px wide and centre-cropped to 2240x960.
- Writes assets/swing/0001.webp ... plus assets/swing/manifest.json.
"""
import argparse, json, shutil, subprocess, tempfile
from pathlib import Path
from PIL import Image
from rembg import remove, new_session

W, H = 2240, 960

ap = argparse.ArgumentParser()
ap.add_argument("video")
ap.add_argument("--start", type=float, required=True)
ap.add_argument("--end", type=float, required=True)
ap.add_argument("--impact", type=float, required=True)
ap.add_argument("--frames", type=int, default=72)
ap.add_argument("--out", default="assets/swing")
ap.add_argument("--model", default="isnet-general-use", help="isnet-general-use keeps the club; u2net_human_seg tends to drop it")
a = ap.parse_args()

out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
for f in out.glob("*.webp"): f.unlink()
dur = a.end - a.start
fps = a.frames / dur

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["ffmpeg", "-loglevel", "error", "-ss", str(a.start), "-t", str(dur), "-i", a.video,
                    "-vf", f"fps={fps:.4f},scale={W}:-2:flags=lanczos,crop={W}:{H}",
                    f"{tmp}/%04d.png"], check=True)
    raw = sorted(Path(tmp).glob("*.png"))
    session = new_session(a.model)
    for i, f in enumerate(raw, 1):
        cut = remove(Image.open(f), session=session, alpha_matting=True)
        cut.save(out / f"{i:04d}.webp", "WEBP", quality=82, method=6)
        print(f"\r{i}/{len(raw)}", end="", flush=True)

count = len(list(out.glob("*.webp")))
impact = max(1, min(count, round((a.impact - a.start) / dur * count)))
(out / "manifest.json").write_text(json.dumps({"count": count, "pattern": f"{a.out}/{{n}}.webp", "pad": 4, "impact": impact}))
print(f"\nwrote {count} frames, impact on frame {impact}")
