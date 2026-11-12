"""Upscale a pack's strokes with Real-ESRGAN, for big type.

A pack's strokes are drawn at one height (the marker's 150px). Behind a
headline on a sharp screen they're shown three or four times that, and
blur. This makes @2x and @4x copies of each stroke beside it, which
packStrokes() picks from by the size a line needs.

The strokes are one colour on transparent, so what's upscaled is their
alpha, as a grey image: Real-ESRGAN (x4plus, from patina's models) on the
GPU where there is one, then the @2x from the @4x, downsampled. Real-ESRGAN
gives crisp edges and dry-brush streaks but smooths the marker's grain
away, so the grain is put back: the stroke resized plainly, divided by its
own local average, is the grain, and multiplies the upscale. Saved as WebP
(lossy, alpha included), several times smaller than PNG at these sizes.

    python scripts/upscale-packs.py packs/marker [--model path/to/RealESRGAN_x4plus.pth]

Needs torch, spandrel, numpy and Pillow (patina's environment has them).
"""

import argparse
import json
import os
import sys
from pathlib import Path

import numpy as np
import torch
from PIL import Image, ImageFilter
from spandrel import ModelLoader


def device():
    if torch.backends.mps.is_available():
        return torch.device("mps")
    if torch.cuda.is_available():
        return torch.device("cuda")
    return torch.device("cpu")


def upscale_alpha(model, dev, alpha, pad=16, tile=256):
    """alpha: HxW uint8 → (4H)x(4W) uint8, through the model as a grey image,
    a tile across at a time (overlapping, so no seams), to fit in memory."""
    s = model.scale
    a = np.pad(alpha, pad, mode="constant").astype(np.float32) / 255
    H, W = a.shape
    out = np.zeros((H * s, W * s), np.float32)
    weight = np.zeros_like(out)
    x0 = 0
    while True:
        x1 = min(W, x0 + tile + 2 * pad)
        piece = a[:, x0:x1]
        x = torch.from_numpy(np.stack([piece, piece, piece])[None]).to(dev)
        with torch.no_grad():
            y = model(x)[0].clamp(0, 1).mean(0).cpu().numpy()
        # blend the overlaps: each tile weighed down towards its ends
        ramp = np.ones(y.shape[1], np.float32)
        edge = pad * s
        if x0 > 0:
            ramp[:edge] = np.linspace(0, 1, edge)
        if x1 < W:
            ramp[-edge:] = np.linspace(1, 0, edge)
        out[:, x0 * s : x1 * s] += y * ramp
        weight[:, x0 * s : x1 * s] += ramp
        if x1 >= W:
            break
        x0 = x1 - 2 * pad
    out /= np.maximum(weight, 1e-6)
    out = out[pad * s : -pad * s, pad * s : -pad * s]
    return (out * 255 + 0.5).astype(np.uint8)


def with_grain(big, alpha):
    """The upscale's edges, with the original's grain inside it."""
    f = lambda a: a.astype(np.float32) / 255
    plain = f(np.array(Image.fromarray(alpha).resize(big.shape[::-1], Image.LANCZOS)))
    local = f(np.array(Image.fromarray((plain * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10))))
    grain = np.clip(plain / np.maximum(local, 0.05), 0, 1.3)
    return (np.clip(f(big) * grain, 0, 1) * 255 + 0.5).astype(np.uint8)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pack", type=Path)
    default = Path(os.environ.get("PATINA", Path.home() / "Documents/Dev/patina")) / "models/RealESRGAN_x4plus.pth"
    ap.add_argument("--model", type=Path, default=default)
    ap.add_argument("--again", action="store_true", help="redo strokes already upscaled")
    args = ap.parse_args()

    manifest = json.loads((args.pack / "pack.json").read_text())
    if "files" not in manifest:
        sys.exit("only packs of separate files for now (a sprite's rows would bleed into each other)")
    dev = device()
    model = ModelLoader().load_from_file(str(args.model)).model.eval().to(dev)
    assert model.scale == 4, "expects a 4x model"

    for scale in (2, 4):
        (args.pack / f"@{scale}x").mkdir(exist_ok=True)
    for entry in manifest["files"]:
        name = Path(entry["src"]).with_suffix(".webp").name
        if (args.pack / "@2x" / name).exists() and not args.again:
            continue  # done already
        src = Image.open(args.pack / entry["src"]).convert("RGBA")
        rgba = np.array(src)
        ink = rgba[..., 3] > 10
        colour = np.median(rgba[..., :3][ink], axis=0).astype(np.uint8) if ink.any() else np.array([255, 255, 255], np.uint8)
        big = with_grain(upscale_alpha(model, dev, rgba[..., 3]), rgba[..., 3])
        for scale in (4, 2):
            alpha = big if scale == 4 else np.array(Image.fromarray(big).resize((src.width * 2, src.height * 2), Image.LANCZOS))
            out = np.zeros((*alpha.shape, 4), np.uint8)
            out[..., :3] = colour
            out[..., 3] = alpha
            Image.fromarray(out, "RGBA").save(args.pack / f"@{scale}x" / name, quality=82, alpha_quality=85, method=6)
        print(entry["src"], src.size, "→", (src.width * 4, src.height * 4), flush=True)

    # where each scale's copy of a stroke is: {name} is its file's name without the extension
    manifest["scales"] = {"2": "@2x/{name}.webp", "4": "@4x/{name}.webp"}
    (args.pack / "pack.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main()
