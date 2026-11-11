"""Renders packs/paper/: seamless tiles of blank paper, made with patina (Drew Schorno's media emulator), at
screen scale (96 CSS px an inch, drawn at 2x), under soft room light.

  PY=~/tempest-tools/venv/bin/python   # patina's environment (numpy, scipy, numba, pillow)
  $PY scripts/paper-tiles.py /tmp/tiles 512 offset,kraft,...
  then copy each into packs/paper/ under its name there (offset is "white", watercolour "watercolor",
  recycled_paper "recycled", construction_black "black"), and its tint and fibre length into papers.json.

PATINA (environment variable) is patina's checkout (~/Documents/Dev/patina unless said). Each tile is made
seamless by blending it with a copy of itself shifted half a tile each way, weighted to the copy at the
edges, and rescaled so the blend doesn't flatten the texture."""
import os
import sys, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.environ.get("PATINA", os.path.expanduser("~/Documents/Dev/patina")))
from patina.core import Ctx, lin_to_srgb
from patina.printing import paper as P

out = sys.argv[1]
N = int(sys.argv[2]) if len(sys.argv) > 2 else 512
ppm = 2 * 96 / 25.4                      # px per mm: CSS px at 96 dpi, drawn at 2x
kinds = sys.argv[3].split(",") if len(sys.argv) > 3 else ["offset", "cream", "newsprint", "kraft", "washi", "watercolour", "recycled_paper", "construction_black"]
meta = {}
for kind in kinds:
    ctx = Ctx(seed=7, width_mm=N / ppm)
    ctx.sheet["light"] = "room"
    Rp, psf, tex = P.paper(N, N, ppm, ctx, kind)
    R = P.lit(np.asarray(Rp), N, N, ppm, ctx, kind)
    img = np.asarray(lin_to_srgb(np.asarray(R)), np.float32)
    # seamless: blend with a half-turned copy, weighted to the copy at the edges
    rolled = np.roll(np.roll(img, N // 2, 0), N // 2, 1)
    t = np.abs(np.linspace(-1, 1, N))
    w1 = np.clip((1 - t) * 1.6, 0, 1)
    w = (w1[:, None] * w1[None, :])[..., None]
    mean = img.mean((0, 1), keepdims=True)
    blend = (w * (img - mean) + (1 - w) * (rolled - mean)) / np.sqrt(w * w + (1 - w) * (1 - w)) + mean
    a = np.clip(blend * 255 + 0.5, 0, 255).astype(np.uint8)
    path = f"{out}/{kind}.jpg"
    Image.fromarray(a).save(path, quality=88, optimize=True, progressive=True)
    tint = P.PAPERS[kind]["tint"]
    meta[kind] = {"tint": tint, "fibre_len_mm": P.PAPERS[kind]["fibre_len"], "fibre": P.PAPERS[kind]["fibre"]}
    print(kind, path, a.mean((0, 1)).round(1), a.std((0, 1)).round(2))
json.dump(meta, open(f"{out}/meta.json", "w"), indent=1)
