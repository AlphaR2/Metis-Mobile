"""Resize the generated game art into the app's assets folder.

Source (outside the repo): the cut-out PNGs. Output: WebP with alpha, 512 px for sprites,
backgrounds kept at their native size. Run with a Python that has Pillow:

    python scripts/prepare-assets.py [SOURCE_DIR]
"""
import sys
from pathlib import Path
from PIL import Image

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else "/Users/mac/works/side/_notes/ofibox-test/cutouts")
OUT = Path(__file__).resolve().parent.parent / "assets" / "game"

# (source file, group, output name, max side)
ITEMS = [
    ("01-head-red", "fight", "head-red", 512),
    ("02-body-red", "fight", "body-red", 512),
    ("03-head-blue", "fight", "head-blue", 512),
    ("04-body-blue", "fight", "body-blue", 512),
    ("glove", "fight", "glove-red", 384),
    ("05-glove-blue", "fight", "glove-blue", 384),
    ("06-boots", "fight", "boots", 384),
    ("07-hit-spark", "fight", "hit-spark", 384),
    ("08-ring-arena", "fight", "arena", 1360),
    ("plane", "liftoff", "plane", 512),
    ("09-propeller", "liftoff", "propeller", 256),
    ("10-flame", "liftoff", "flame", 256),
    ("11-pilot-calm", "liftoff", "pilot-calm", 256),
    ("12-pilot-excited", "liftoff", "pilot-excited", 256),
    ("13-pilot-nervous", "liftoff", "pilot-nervous", 256),
    ("14-pilot-proud", "liftoff", "pilot-proud", 256),
    ("15-sky", "liftoff", "sky", 1360),
    ("16-rung-unlit", "liftoff", "rung-unlit", 384),
    ("17-rung-lit", "liftoff", "rung-lit", 384),
    ("22-coin-frame", "shared", "coin-frame", 256),
    ("23-chips", "shared", "chips", 384),
]

for name, group, out_name, side in ITEMS:
    src = SRC / f"{name}.png"
    if not src.exists():
        print("MISSING", src)
        continue
    im = Image.open(src).convert("RGBA")
    im.thumbnail((side, side), Image.LANCZOS)
    dest = OUT / group / f"{out_name}.webp"
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, "WEBP", quality=88, method=6)
    print(f"{group}/{out_name}.webp {im.size} {dest.stat().st_size // 1024} KB")
