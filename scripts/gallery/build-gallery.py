"""Web copies of Maimoon's own pieces for the Art & Gifts page (D-065).

Run once on a computer with Python, OpenCV, NumPy and Pillow; never in the browser:

    python scripts/gallery/build-gallery.py <folder with the originals as <id>.png or .jpg> src/components/gallery/art

Each photo is straightened to the edge of its frame or page, and grey phone light is evened out so
paper is white again. The drawing itself is never changed.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

FULL = [(0, 0), (1, 0), (1, 1), (0, 1)]
box = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]

# file name: (original, corners as shares of the photo from top left clockwise, light)
# light: "paper" evens out shadows on white paper, "dim" only brightens, None leaves it alone
PIECES = {
    'lovebirds': ('797', box(0.02, 0.055, 0.98, 0.86), 'paper'),
    'swan': ('799', FULL, 'dim'),
    'artist-of-your-life': ('801', [(0.05, 0.075), (0.95, 0.075), (0.975, 0.94), (0.025, 0.94)], 'dim'),
    'sunflowers': ('798', box(0, 0.008, 1, 1), 'paper'),
    'butterfly-sunflower': ('803', [(0.085, 0.085), (0.94, 0.085), (0.972, 0.96), (0.042, 0.96)], 'paper'),
    'heart-flowers': ('804', [(0.075, 0.08), (0.905, 0.08), (0.94, 0.94), (0.042, 0.94)], 'paper'),
    'bride': ('800', box(0, 0.045, 1, 1), 'paper'),
    'fresh-beginning': ('796', FULL, 'paper'),
    'your-value': ('805', box(0.02, 0.05, 0.972, 0.925), 'paper'),
    'hearts-path': ('807', box(0.08, 0, 1, 0.985), 'paper'),
    'art-is-my-voice': ('547', FULL, None),
    'good-teacher': ('860', FULL, None),
    'hope': ('857', FULL, None),
    'faith': ('909', box(0.02, 0.012, 0.98, 0.982), None),
    'pray': ('859', FULL, None),
    'trust': ('861', FULL, None),
    'potential': ('813', FULL, 'dim'),
    'serenity': ('908', box(0.014, 0.012, 0.986, 0.984), None),
    'love-nature': ('806', FULL, 'paper'),
    'frame-refuge': ('816', [(0.088, 0.071), (0.902, 0.074), (0.91, 0.902), (0.085, 0.908)], 'dim'),
    'frame-glory': ('817', [(0.089, 0.093), (0.895, 0.092), (0.896, 0.909), (0.089, 0.91)], 'dim'),
    'frame-warrior': ('818', [(0.076, 0.089), (0.904, 0.086), (0.905, 0.93), (0.076, 0.926)], 'dim'),
    'frame-delight': ('815', [(0.092, 0.098), (0.876, 0.093), (0.879, 0.883), (0.089, 0.888)], 'dim'),
    'frame-impossible': ('863', [(0.329, 0.136), (0.681, 0.14), (0.686, 0.846), (0.327, 0.849)], None),
}
WIDTH, TALLEST = 900, 1260


def piece(src: Path, art: str, corners, light) -> Image.Image:
    file = next(f for f in (src / f'{art}.png', src / f'{art}.jpg') if f.exists())
    img = cv2.imread(str(file))
    h, w = img.shape[:2]
    quad = (np.array(corners) * (w, h)).astype(np.float32)
    side = lambda a, b: float(np.hypot(*(quad[a] - quad[b])))
    ratio = (side(0, 3) + side(1, 2)) / (side(0, 1) + side(2, 3))
    out_w = round(min(WIDTH, TALLEST / ratio))
    size = (out_w * 2, round(out_w * ratio) * 2)
    img = cv2.warpPerspective(img, cv2.getPerspectiveTransform(quad, np.array(box(0, 0, *size), np.float32)), size, flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
    img = cv2.resize(img, (size[0] // 2, size[1] // 2), interpolation=cv2.INTER_AREA).astype(np.float32)
    if light == 'paper':
        small = cv2.resize(img, None, fx=1 / 8, fy=1 / 8, interpolation=cv2.INTER_AREA)
        paper = cv2.GaussianBlur(cv2.dilate(small, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (45, 45))), (0, 0), 12)
        img = img / cv2.resize(paper, (img.shape[1], img.shape[0])) * 252
    elif light == 'dim':
        img *= min(1.3, max(1, 250 / np.percentile(img.max(axis=2), 90)))
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)[..., ::-1])


if __name__ == '__main__':
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    total = 0
    for name, args in PIECES.items():
        im = piece(src, *args)
        im.save(out / f'{name}.webp', 'WEBP', quality=76, method=6)
        kb = (out / f'{name}.webp').stat().st_size / 1024
        total += kb
        print(name, im.size, f'{kb:.0f} KB')
    print(f'{total:.0f} KB')
