"""Builds the home page's top-section art from Maimoon's own work (D-061).

Run once on a computer with Python, OpenCV, NumPy and Pillow; never in the browser:

    python scripts/hero/build-hero-art.py <folder with the originals as <id>.png> scripts/hero/lettering-plain.webp public/lettering

lettering-plain.webp is the output of scripts/lettering (R = ink coverage, G = reveal order).
Writes, in public/lettering, and the column pictures in src/components/home/art:
    lettering-still.webp   her lettering filled with patches of paint and an ink edge, the way she
                           painted "Art is my voice" (547); it is the page's first picture
    lettering-order.webp   grey: when each part of a stroke was drawn (from scripts/lettering), for the writing effect
    garland.webp           her butterfly, sunflower, daisy, ladybird and flowers, cut out in their own colours
"""
import importlib.util
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

spec = importlib.util.spec_from_file_location('wall', Path(__file__).parent.parent / 'wallpaper' / 'build-wallpaper.py')
wall = importlib.util.module_from_spec(spec)
spec.loader.exec_module(wall)

W, H = 1490, 923  # the lettering's own size; every position below is on this canvas
OUT_W = 1200  # written size: the section is at most 760 CSS px wide
INK = (0x15, 0x12, 0x0E)
PAINT = [wall.CORAL, wall.SUN, wall.BLUE, wall.MINT, wall.LILAC]
PATCH = 74  # px between patch centres
EDGE_STEPS = 4  # levels of edge softness
ORDER_W = 900
EDGE = 5  # px the ink edge sticks out, down and to the right


def paint_patches(seed: int = 547) -> np.ndarray:
    """Jagged patches of the palette: nearest-centre cells with torn edges, no two neighbours alike."""
    rng = np.random.default_rng(seed)
    cols, rows = W // PATCH + 3, H // PATCH + 3
    centres, colour = [], np.zeros((rows, cols), int)
    for r in range(rows):
        for c in range(cols):
            near = {colour[r, c - 1] if c else -1, colour[r - 1, c] if r else -1, colour[r - 1, (c + 1) % cols] if r else -1}
            colour[r, c] = rng.choice([i for i in range(len(PAINT)) if i not in near])
            centres.append(((c - 1 + rng.uniform(0.1, 0.9)) * PATCH, (r - 1 + rng.uniform(0.1, 0.9)) * PATCH))
    centres = np.array(centres, np.float32)

    def noise(scale: int, power: float) -> np.ndarray:
        small = rng.uniform(-1, 1, (H // scale + 2, W // scale + 2)).astype(np.float32)
        return cv2.resize(small, (W, H), interpolation=cv2.INTER_LINEAR) * power

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    x, y = xx + noise(34, 22) + noise(12, 9), yy + noise(34, 22) + noise(12, 9)
    best, which = np.full((H, W), 1e12, np.float32), np.zeros((H, W), int)
    for i, (cx, cy) in enumerate(centres):
        d = (x - cx) ** 2 + (y - cy) ** 2
        closer = d < best
        best[closer], which[closer] = d[closer], i
    return np.array(PAINT, np.uint8)[colour.reshape(-1)[which]]


def paint_lettering(source: Path, out: Path) -> None:
    src = np.asarray(Image.open(source).convert('RGB'))
    assert src.shape[:2] == (H, W), src.shape
    ink, order = src[..., 0], src[..., 1]
    edge = np.zeros_like(ink)
    for i in range(1, EDGE + 1):  # the letter pushed down and right, as her pen edge
        edge[i:, i:] = np.maximum(edge[i:, i:], ink[:-i, :-i])
    a, e = ink[..., None] / 255, edge[..., None] / 255
    alpha = a + e * (1 - a)
    rgb = (paint_patches() * a + np.array(INK) * e * (1 - a)) / np.maximum(alpha, 1e-6)
    cover = (alpha[..., 0] * 255).round().astype(np.uint8)

    # the ink edge appears together with the stroke it belongs to
    _, label = cv2.distanceTransformWithLabels((order == 0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    first = np.zeros(label.max() + 1, np.uint8)
    first[label[order > 0]] = order[order > 0]

    # flat colours and few edge steps, stored exactly: smaller and crisper than a lossy picture
    size = (OUT_W, round(H * OUT_W / W))
    colours = np.vstack([PAINT, [INK]]).astype(np.uint8)
    full = np.asarray(Image.fromarray(np.dstack([rgb.round().astype(np.uint8), cover])).resize(size, Image.LANCZOS))
    flat = colours[np.argmin(((full[..., None, :3].astype(int) - colours.astype(int)) ** 2).sum(-1), axis=-1)]
    soft = (np.round(full[..., 3] / 255 * EDGE_STEPS) / EDGE_STEPS * 255).round().astype(np.uint8)
    flat[soft == 0] = 0
    Image.fromarray(np.dstack([flat, soft])).save(out / 'lettering-still.webp', 'WEBP', lossless=True, quality=100, method=6)

    # the order only needs to be right near the ink, in 63 steps, at a smaller size
    near = cv2.dilate(cover, wall.disc(9)) > 0
    steps = np.where(near, np.maximum(1, np.round(first[label] / 255 * 63)) * 4, 0).astype(np.uint8)
    small = Image.fromarray(steps).resize((ORDER_W, round(H * ORDER_W / W)), Image.NEAREST)
    Image.merge('RGB', [small] * 3).save(out / 'lettering-order.webp', 'WEBP', lossless=True, quality=100, method=6)


# (motif, centre x, centre y, longest side, tilt), behind the lettering, in its empty corners
GARLAND = [
    ('butterfly', 1335, 150, 262, 14), ('sunflower', 185, 742, 330, -8), ('daisy', 1395, 395, 168, 12), ('red_flower', 640, 45, 92, 0),
    ('leaf_pair', 395, 868, 170, 190), ('ladybird', 1425, 600, 80, 10), ('red_flower', 705, 872, 78, 170), ('daisy', 145, 92, 170, -14),
]


def cut_out(src: Path, name: str, longest: int, tilt: float) -> Image.Image:
    """One motif in its own colours on a clear background, with the paper's grey taken out."""
    art, _, outline = wall.MOTIFS[name]
    img = cv2.imread(str(src / f'{art}.png'))
    k = img.shape[1] / wall.VIEW_W[art]
    x, y, w, h = cv2.boundingRect((np.array(outline, np.float32) * k).astype(np.int32))
    crop = img[y - 6:y + h + 6, x - 6:x + w + 6]
    mask = wall.cut(src, name, silhouette=True)
    crop = cv2.resize(crop, mask.shape[::-1], interpolation=cv2.INTER_AREA)
    paper = np.percentile(crop[mask < 40], 80, axis=0)
    crop = np.clip(crop / paper * 262, 0, 255)[..., ::-1]
    grey = crop.mean(axis=2, keepdims=True)
    crop = np.clip(grey + (crop - grey) * 1.18, 0, 255).astype(np.uint8)
    mask = cv2.erode(mask, wall.disc(5))
    im = Image.fromarray(np.dstack([crop, mask])).rotate(tilt, expand=True, resample=Image.BICUBIC)
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    s = longest / max(im.size)
    return im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)


def garland(src: Path, out: Path) -> None:
    canvas = Image.new('RGBA', (W, H))
    for name, cx, cy, longest, tilt in GARLAND:
        im = cut_out(src, name, longest, tilt)
        canvas.alpha_composite(im, (max(0, min(W - im.width, cx - im.width // 2)), max(0, min(H - im.height, cy - im.height // 2))))
    canvas.resize((OUT_W, round(H * OUT_W / W)), Image.LANCZOS).save(out / 'garland.webp', 'WEBP', quality=62, alpha_quality=60, method=6)


# The moving columns: file name: (painting, left, top, right) as shares of the photo; always 3:4.
COLUMNS = {
    'good-teacher': ('860', 0, 0.03, 1), 'art-is-my-voice': ('547', 0.07, -0.06, 0.93), 'brush-words': ('91', 0.07, 0, 0.97),
    'hope': ('857', 0, 0, 1), 'love-nature': ('806', 0.04, -0.1, 1), 'potential': ('813', 0, -0.035, 1),
    'love-birds': ('797', 0.02, 0.04, 0.98), 'swan': ('799', 0, 0, 1), 'artist-of-your-life': ('801', 0.06, 0.065, 0.95),
    'sunflowers': ('798', 0, 0.004, 1), 'heart-flowers': ('804', 0.05, 0.09, 0.93), 'patterns': ('848', 0.14, 0.21, 0.78),
}


def column_pictures(src: Path, out: Path) -> None:
    out.mkdir(parents=True, exist_ok=True)
    for name, (art, left, top, right) in COLUMNS.items():
        img = cv2.imread(str(src / f'{art}.png'))
        h, w = img.shape[:2]
        x0, x1, y0 = round(left * w), round(right * w), round(top * h)
        y1 = y0 + round((x1 - x0) / 0.75)
        img = cv2.copyMakeBorder(img, max(0, -y0), max(0, y1 - h), 0, 0, cv2.BORDER_REPLICATE)
        y0, y1 = max(0, y0), y1 + max(0, -y0)
        img = cv2.resize(img[y0:y1, x0:x1], (480, 640), interpolation=cv2.INTER_AREA).astype(np.float32)
        img *= min(1.3, max(1, 250 / np.percentile(img.max(axis=2), 90)))  # a dim phone photo gets white paper again
        Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)[..., ::-1]).save(out / f'{name}.webp', 'WEBP', quality=74, method=6)


if __name__ == '__main__':
    src, plain, out = (Path(p) for p in sys.argv[1:4])
    out.mkdir(parents=True, exist_ok=True)
    paint_lettering(plain, out)
    garland(src, out)
    column_pictures(src, Path(__file__).parent.parent.parent / 'src' / 'components' / 'home' / 'art')
    for f in sorted(out.glob('*.webp')):
        print(f.name, Image.open(f).size, f'{f.stat().st_size / 1024:.0f} KB')
