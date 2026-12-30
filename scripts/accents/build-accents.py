"""Cuts the home page's accents out of Maimoon's own paintings and pen strokes (D-063).

Run once on a computer with Python, OpenCV, NumPy and Pillow; never in the browser:

    python scripts/accents/build-accents.py <folder with the originals as <id>.png> public/accents

The paper becomes see-through, painted shapes stay solid, and thin pen lines are recoloured so they
show on the light and the dark theme. swash.webp is a mask: the page gives it its colour.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

GREEN, CORAL = (0x2F, 0x9A, 0x48), (0xFF, 0x5A, 0x3C)

# name: painting, crop (left, top, right, bottom), areas to leave out (same shares of the photo),
# colour for thin pen lines, mirrored, written width in px
ACCENTS = {
    'lovebirds': ('797', (0, 0.075, 0.86, 0.81), [(0.455, 0, 1, 0.33), (0.7, 0.29, 1, 0.41), (0.19, 0.655, 0.275, 0.77), (0.6, 0.745, 0.72, 0.82), (0, 0.66, 0.03, 0.72)], None, True, 640),
    'sunflowers': ('798', (0.17, 0.015, 0.83, 0.349), [(0.17, 0.325, 0.2, 0.349)], GREEN, False, 520),
    'heart-flowers': ('804', (0.12, 0.393, 0.8, 0.85), [(0.462, 0.33, 0.8, 0.45), (0.12, 0.33, 0.352, 0.41)], GREEN, False, 440),
    'sprig': ('806', (0.36, 0.62, 0.905, 0.985), [(0.3, 0.55, 0.53, 0.672), (0.3, 0.6, 0.42, 0.7)], CORAL, False, 480),
}


def cut(src: Path, art: str, box, skip, ink, mirrored: bool, width: int) -> Image.Image:
    img = cv2.imread(str(src / f'{art}.png'))
    h, w = img.shape[:2]
    x0, y0, x1, y1 = (round(v * s) for v, s in zip(box, (w, h, w, h)))
    k = min(1, 2 * width / (x1 - x0))  # work at twice the written size
    img = cv2.resize(img, None, fx=k, fy=k, interpolation=cv2.INTER_AREA).astype(np.float32)
    h, w = img.shape[:2]
    # even out the light: the paper is the bright, wide background
    small = cv2.resize(img, (w // 8, h // 8), interpolation=cv2.INTER_AREA)
    paper = cv2.GaussianBlur(cv2.dilate(small, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))), (0, 0), 14)
    img = np.clip(img / cv2.resize(paper, (w, h)) * 255, 0, 255)
    x0, y0, x1, y1 = (round(v * s) for v, s in zip(box, (w, h, w, h)))
    for a, b, c, d in skip:
        img[round(b * h):round(d * h), round(a * w):round(c * w)] = 255
    img = img[y0:y1, x0:x1]

    light, spread = img.min(axis=2), img.max(axis=2) - img.min(axis=2)
    lines = np.clip((226 - light) / 90, 0, 1)
    paint = ((spread > 46) & (light < 215)).astype(np.uint8) * 255  # coloured paint, not grey pen or shadow
    paint = cv2.morphologyEx(paint, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    paint = cv2.morphologyEx(paint, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    dark = cv2.morphologyEx((light < 120).astype(np.uint8) * 255, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
    paint |= dark  # dark painted areas, such as a sunflower's middle, are not pen lines
    solid = np.zeros_like(paint)
    shapes, _ = cv2.findContours(paint, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(solid, [c for c in shapes if cv2.contourArea(c) > 500], -1, 255, cv2.FILLED)
    near = cv2.dilate(solid, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))) > 0
    soft = cv2.GaussianBlur(solid, (0, 0), 1.2).astype(np.float32) / 255

    rgb = img[..., ::-1].copy()
    if ink:
        rgb[~near] = ink
    # paper caught between petals and branches: white, flat and bigger than a highlight in the paint
    white = ((light > 232) & (spread < 16)).astype(np.uint8)
    _, spot, size, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(white, cv2.MORPH_OPEN, np.ones((3, 3))), connectivity=4)
    pocket = np.isin(spot, 1 + np.flatnonzero(size[1:, cv2.CC_STAT_AREA] > 90)).astype(np.uint8)
    soft *= 1 - cv2.GaussianBlur(cv2.dilate(pocket, np.ones((5, 5))), (0, 0), 1).astype(np.float32)
    alpha = np.maximum(soft, lines)
    # drop dust: specks that touch nothing
    n, label, stats, _ = cv2.connectedComponentsWithStats((alpha > 0.25).astype(np.uint8), connectivity=8)
    keep = np.isin(label, [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > 260])
    alpha *= cv2.dilate(keep.astype(np.uint8), np.ones((3, 3)))
    out = Image.fromarray(np.dstack([rgb, alpha * 255]).round().astype(np.uint8))
    out = out.crop(out.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox())
    if mirrored:
        out = out.transpose(Image.FLIP_LEFT_RIGHT)
    return out.resize((width, round(out.height * width / out.width)), Image.LANCZOS)


def swash(src: Path) -> Image.Image:
    """The long tail under her "Scribbles", from scripts/hero/lettering-plain.webp."""
    a = np.asarray(Image.open(src).convert('RGB'))[..., 0].copy()
    keep = np.zeros_like(a)
    cv2.fillPoly(keep, [np.array([(790, 765), (1010, 762), (1225, 815), (1262, 822), (1300, 700), (1490, 700), (1490, 923), (790, 923)])], 255)
    a = np.where(keep > 0, a, 0).astype(np.uint8)
    _, label, stats, _ = cv2.connectedComponentsWithStats((a > 40).astype(np.uint8), connectivity=8)
    im = Image.fromarray(np.where(label == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA]), a, 0).astype(np.uint8))
    im = im.crop(im.point(lambda v: 255 if v > 40 else 0).getbbox())
    im = im.resize((360, round(im.height * 360 / im.width)), Image.LANCZOS)
    return Image.merge('RGBA', [Image.new('L', im.size, 0)] * 3 + [im.point(lambda v: round(v / 51) * 51)])


if __name__ == '__main__':
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    for name, args in ACCENTS.items():
        cut(src, *args).save(out / f'{name}.webp', 'WEBP', quality=68, alpha_quality=70, method=6)
    swash(Path(__file__).parent.parent / 'hero' / 'lettering-plain.webp').save(out / 'swash.webp', 'WEBP', lossless=True, method=6)
    for f in sorted(out.glob('*.webp')):
        print(f.name, Image.open(f).size, f'{f.stat().st_size / 1024:.0f} KB')
