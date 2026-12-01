"""Antwerp map assets for the Clay Atlas camera (the AI map is already label-free, so nothing is erased here).

  SKILL/scripts/py tools/map_antwerp.py .        → data/map_clean.jpg, data/map_base.jpg, data/map_mask.png

map_clean.jpg : the map as drawn (used as IMG.map).
map_mask.png  : white = the Antwerp Diamond Centre block, measured from the map's own antique-gold fill blob
                plus the burgundy building outlines around it. src/shots.js uses it as the alpha for the reveal.
map_base.jpg  : the map with that block masked out under a navy wash, so the reveal can show the district
                "appearing" (same trick the Louvre build used for the museum footprint).
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

P = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
SRCD = P / 'data/map.png'

NAVY = (27, 36, 64)          # sheet 4: DEEP NAVY


def main():
    im = Image.open(SRCD).convert('RGB')
    a = np.asarray(im).astype(np.float32)
    h, w = a.shape[:2]

    # the Diamond Centre: the map's own antique-gold fill blob (u .337-.398 v .475-.560) grown a little,
    # united with the burgundy building outlines that surround it.
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gold = (r > 190) & (g > 150) & (b < 140)
    lab, n = ndimage.label(gold)
    sizes = ndimage.sum(gold, lab, range(1, n + 1))
    # pick the gold parcel inside the diamond district (other tan patches sit elsewhere on the sheet)
    cand = []
    for i in range(1, n + 1):
        ys, xs = np.nonzero(lab == i)
        cu, cv = xs.mean() / w, ys.mean() / h
        if sizes[i - 1] > 500 and 0.30 < cu < 0.45 and 0.44 < cv < 0.62:
            cand.append((sizes[i - 1], i))
    assert cand, 'no antique-gold parcel found in the diamond district'
    big = max(cand)[1]
    block = (lab == big)
    ys, xs = np.nonzero(block)
    bu = xs.min() / w, xs.max() / w
    bv = ys.min() / h, ys.max() / h

    bur = (r > 70) & (r < 160) & (g < 80) & (b < 80)
    near = np.zeros_like(bur)
    x0, x1 = int(bu[0] * w) - 24, int(bu[1] * w) + 30
    y0, y1 = int(bv[0] * h) - 24, int(bv[1] * h) + 34
    near[y0:y1, x0:x1] = bur[y0:y1, x0:x1]
    block = ndimage.binary_dilation(block | ndimage.binary_dilation(near, iterations=4), iterations=10)

    # a tidy tilted quad over the block so the reveal reads as one parcel, not a splodge
    quad = [(0.332, 0.464), (0.417, 0.500), (0.424, 0.588), (0.339, 0.553)]
    qc = Image.new('L', (w, h))
    ImageDraw.Draw(qc).polygon([(u * w, v * h) for u, v in quad], fill=255)
    mask = block | (np.asarray(qc) > 127)
    mask = ndimage.binary_closing(mask, iterations=2)

    out = P / 'data/map_clean.jpg'
    im.save(out, quality=92)

    m = P / 'data/map_mask.png'
    Image.fromarray((mask.astype(np.uint8) * 255)).save(m)

    # map_base: the parcel blanked to navy with paper grain, so the reveal has something to lift out of
    base = a.copy()
    wash = np.asarray(NAVY, np.float32)
    base[mask] = wash * 0.92 + (np.random.default_rng(4).normal(0, 6, (mask.sum(), 3)))
    base = np.clip(base, 0, 255)
    Image.fromarray(base.astype(np.uint8)).save(P / 'data/map_base.jpg', quality=92)

    ys, xs = np.nonzero(mask)
    print(f'mask: {mask.mean() * 100:.2f}% of the map, u {xs.min() / w:.3f}-{xs.max() / w:.3f} v {ys.min() / h:.3f}-{ys.max() / h:.3f}')
    print(f'block centroid u {xs.mean() / w:.3f} v {ys.mean() / h:.3f}')
    print('wrote map_clean.jpg, map_base.jpg, map_mask.png')


if __name__ == '__main__':
    main()
