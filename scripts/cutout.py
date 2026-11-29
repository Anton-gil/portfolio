"""Cuts Anton's photo out of its baked-in checkerboard background.

The checkerboard is two light greys, so: flood out from the image edges through light, colourless
pixels (his white shirt is enclosed by the jacket, so the flood never reaches it), then clear any
checkerboard pockets left inside the curls, and soften the edge.

Usage: python -I scripts/cutout.py <photo.png> <out.webp> <preview.png>
"""
import sys

import numpy as np
from PIL import Image

src, out, preview = sys.argv[1:4]
im = Image.open(src).convert('RGB')
rgb = np.asarray(im).astype(np.int16)
lum = rgb.mean(axis=2)
sat = rgb.max(axis=2) - rgb.min(axis=2)
h, w = lum.shape

# Pixels that could be checkerboard: light and colourless.
candidate = (sat < 16) & (lum > 185)


def dilate(m):
    d = m.copy()
    d[1:] |= m[:-1]
    d[:-1] |= m[1:]
    d[:, 1:] |= m[:, :-1]
    d[:, :-1] |= m[:, 1:]
    return d


def shifted(a, dy, dx):
    """a moved by (dy, dx), with the edges padded by repeating the border."""
    p = np.pad(a, ((abs(dy), abs(dy)), (abs(dx), abs(dx))), mode='edge')
    return p[abs(dy) + dy:abs(dy) + dy + a.shape[0], abs(dx) + dx:abs(dx) + dx + a.shape[1]]


def box(a, r):
    c = np.pad(a, r, mode='edge').cumsum(0).cumsum(1)
    c = np.pad(c, ((1, 0), (1, 0)))
    return c[2 * r + 1:, 2 * r + 1:] - c[:-2 * r - 1, 2 * r + 1:] - c[2 * r + 1:, :-2 * r - 1] + c[:-2 * r - 1, :-2 * r - 1]


# The checkerboard repeats every ~21.3 px: a background pixel differs from the one ~11 px away
# and matches the one ~21 px away. Smooth shading on the shirt never does both.
pattern = np.zeros_like(candidate)
for sign in (1, -1):
    for axis in ('x', 'y'):
        for half, full in ((10, 21), (11, 21), (11, 22)):
            d1 = (0, sign * half) if axis == 'x' else (sign * half, 0)
            d2 = (0, sign * full) if axis == 'x' else (sign * full, 0)
            flip = np.abs(lum - shifted(lum, *d1)) > 22
            same = np.abs(lum - shifted(lum, *d2)) < 14
            pattern |= flip & same
seed = pattern & candidate
# Keep only places where most of the neighbourhood follows the pattern, so stray matches in the shirt drop out.
seed &= box(seed.astype(np.int32), 5) > 50

# Grow a few pixels into neighbouring light pixels, to catch square edges and the fringe around the hair.
bg = seed
for _ in range(6):
    bg = dilate(bg) & candidate

def flood(seed, within):
    """Everything in `within` connected to `seed`."""
    region = seed & within
    while True:
        grown = dilate(region) & within
        if (grown == region).all():
            return region
        region = grown


# Fill small enclosed specks in the shirt, but keep the big real gaps between his arms and body.
outer = flood(np.pad(np.zeros((h - 2, w - 2), bool), 1, constant_values=True), bg)
holes = bg & ~outer
bg &= ~(holes & (box(holes.astype(np.int32), 10) < 160))

# Keep only the figure connected to the middle of the frame, dropping stray smudges.
start = np.zeros_like(bg)
start[h // 2, w // 2] = True
person = flood(start, ~bg)
# And any small holes left inside his outline.
outside = flood(np.pad(np.zeros((h - 2, w - 2), bool), 1, constant_values=True), ~person)
gaps = ~person & ~outside
person |= gaps & (box(gaps.astype(np.int32), 10) < 160)
bg &= ~(gaps & (box(gaps.astype(np.int32), 10) < 160))

# Grow the background by a pixel to drop the light fringe, then soften the edge.
fg = person & ~dilate(bg)
alpha = fg.astype(np.float32)
for _ in range(2):
    alpha = box(alpha, 1) / 9.0
alpha = np.clip(alpha * 1.15 - 0.075, 0, 1)

rgba = np.dstack([np.asarray(im), (alpha * 255).astype(np.uint8)])
cut = Image.fromarray(rgba, 'RGBA')
# Trim empty space around him, then size for crisp display on high-density screens.
cut = cut.crop(cut.getbbox())
scale = 1100 / cut.height
cut = cut.resize((round(cut.width * scale), 1100), Image.LANCZOS)
cut.save(out, 'WEBP', quality=86, method=6)

# A preview on a dusk-coloured background, to check the edges.
bgcol = Image.new('RGBA', cut.size, (46, 30, 64, 255))
bgcol.alpha_composite(cut)
bgcol.convert('RGB').resize((cut.width // 2, cut.height // 2)).save(preview)
print('saved', out, cut.size, 'background removed %.1f%%' % (100 * bg.mean()))
