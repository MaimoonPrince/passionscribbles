"""Builds the site's wallpaper tile from Maimoon's own paintings (docs/10 step 3).

Run once on a computer with Python, OpenCV, NumPy and Pillow; never in the browser:

    python scripts/wallpaper/build-wallpaper.py <folder with 848.png 803.png 796.png 820.png> <out.webp> [--sheet cutouts.png]

Each motif is cut out of the photo with a hand-placed outline, flattened to one palette colour, and her
pen lines are left as see-through gaps, so the page colour shows through them. That is why one file
works on the light and the dark theme. The blue butterfly on 820 is a bought sticker, so it isn't used.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

# Width of the picture the outlines below were placed on.
VIEW_W = {'848': 1067, '803': 1160, '796': 1068, '820': 1248}

# name: (painting, kind, outline). kind "fill" = a painted shape with pen lines cut out of it;
# "line" = the pen lines themselves.
MOTIFS = {
    'blue_tree': ('848', 'fill', [(412, 300), (420, 252), (450, 243), (485, 250), (500, 285), (532, 310), (530, 375), (512, 398), (503, 440), (495, 462), (462, 490), (440, 490), (432, 466), (402, 448), (410, 410), (400, 370)]),
    'yellow_leaf': ('848', 'fill', [(330, 215), (335, 165), (365, 143), (415, 143), (448, 170), (450, 225), (430, 247), (412, 262), (403, 285), (400, 302), (388, 302), (386, 290), (360, 277), (338, 248)]),
    'balloon': ('848', 'fill', [(168, 205), (185, 165), (225, 158), (258, 190), (258, 240), (240, 262), (214, 272), (190, 264), (168, 240)]),
    'orange_tree': ('848', 'fill', [(357, 548), (362, 512), (380, 492), (382, 466), (410, 455), (434, 464), (441, 492), (470, 483), (486, 500), (478, 530), (478, 560), (462, 595), (440, 625), (425, 632), (423, 688), (411, 688), (412, 632), (385, 620), (354, 590)]),
    'pink_drop': ('848', 'fill', [(322, 975), (328, 920), (350, 880), (404, 840), (462, 885), (487, 960), (474, 1022), (435, 1055), (410, 1060), (408, 1074), (398, 1074), (398, 1060), (360, 1045), (333, 1010)]),
    'mint_fir': ('848', 'fill', [(530, 912), (560, 945), (572, 975), (584, 1012), (592, 1040), (597, 1088), (540, 1092), (525, 1092), (524, 1106), (513, 1106), (513, 1092), (440, 1090), (468, 1030), (480, 960)]),
    'triangle': ('848', 'fill', [(374, 722), (400, 770), (428, 834), (372, 838), (368, 885), (360, 885), (360, 838), (316, 834), (345, 775)]),
    'sprig': ('848', 'fill', [(172, 338), (190, 338), (196, 362), (212, 376), (214, 440), (206, 492), (182, 500), (156, 492), (156, 420), (166, 380)]),
    'spiral': ('848', 'fill', [(722, 838), (728, 803), (750, 786), (790, 785), (812, 796), (815, 818), (824, 836), (818, 858), (800, 873), (785, 878), (784, 902), (774, 902), (774, 878), (742, 872)]),
    'cloud_tree': ('848', 'line', [(530, 260), (580, 215), (585, 178), (660, 176), (668, 218), (728, 222), (728, 290), (660, 322), (634, 352), (592, 350), (572, 326), (545, 310)]),
    'brown_drop': ('848', 'fill', [(638, 358), (668, 395), (694, 470), (697, 520), (672, 557), (635, 567), (598, 552), (575, 505), (580, 450), (610, 392)]),
    'sunflower': ('803', 'fill', [(105, 570), (430, 570), (430, 860), (375, 865), (312, 912), (190, 915), (105, 800)]),
    'butterfly': ('803', 'fill', [(405, 545), (490, 545), (495, 480), (540, 400), (600, 400), (640, 500), (770, 445), (830, 460), (835, 890), (740, 890), (650, 885), (590, 840), (510, 700), (480, 670), (405, 620)]),
    'leaf_pair': ('803', 'fill', [(80, 1215), (140, 1226), (190, 1255), (262, 1262), (314, 1325), (308, 1345), (258, 1386), (205, 1378), (178, 1338), (112, 1330), (82, 1265)]),
    'daisy': ('796', 'fill', [(405, 1140), (410, 1105), (440, 1095), (500, 1112), (550, 1080), (585, 1082), (590, 1098), (632, 1100), (636, 1150), (615, 1165), (624, 1215), (590, 1242), (550, 1220), (530, 1182), (518, 1182), (515, 1228), (470, 1260), (436, 1247), (438, 1185), (455, 1172), (412, 1172)]),
    'ladybird': ('796', 'fill', [(156, 640), (165, 618), (190, 606), (216, 612), (216, 578), (250, 576), (246, 640), (226, 646), (192, 678), (162, 676)]),
    'flourish': ('796', 'line', [(700, 285), (780, 280), (850, 280), (962, 305), (962, 335), (850, 340), (780, 312), (720, 358), (700, 358)]),
    'curl': ('820', 'line', [(425, 955), (440, 930), (500, 930), (550, 990), (545, 1060), (480, 1120), (420, 1128), (380, 1180), (355, 1175), (365, 1120), (395, 1070), (440, 1065), (452, 1098), (500, 1085), (515, 1010), (480, 962)]),
    'swash': ('820', 'line', [(850, 684), (846, 610), (915, 596), (982, 622), (976, 705), (920, 785), (840, 798), (780, 788), (758, 762), (775, 748), (828, 770), (830, 712), (880, 708), (925, 712), (955, 660), (950, 625), (900, 618), (874, 640), (870, 684)]),
    'red_flower': ('820', 'fill', [(142, 1008), (178, 1015), (188, 1029), (212, 1031), (247, 1036), (245, 1052), (205, 1088), (165, 1088), (142, 1050)]),
    'heart': ('803', 'fill', [(1036, 1122), (1068, 1122), (1068, 1158), (1036, 1158)]),
}


def cut(src: Path, name: str, silhouette: bool = False) -> np.ndarray:
    """One motif as a 0..255 coverage mask; with `silhouette`, without the pen lines cut out of it."""
    art, kind, outline = MOTIFS[name]
    img = cv2.imread(str(src / f'{art}.png'))
    k = img.shape[1] / VIEW_W[art]
    pts = (np.array(outline, np.float32) * k).astype(np.int32)
    x, y, w, h = cv2.boundingRect(pts)
    pad = 6
    crop = img[y - pad:y + h + pad, x - pad:x + w + pad]
    inside = np.zeros(crop.shape[:2], np.uint8)
    cv2.fillPoly(inside, [pts - (x - pad, y - pad)], 255)

    # Bring every photo to about the same size, then make its paper white.
    size = 900 / max(crop.shape[:2])
    crop = cv2.resize(crop, None, fx=size, fy=size, interpolation=cv2.INTER_AREA if size < 1 else cv2.INTER_CUBIC)
    inside = cv2.resize(inside, crop.shape[1::-1], interpolation=cv2.INTER_LINEAR) > 127
    paper = np.percentile(crop[inside], 97, axis=0)
    flat = np.clip(crop / paper * 255, 0, 255).astype(np.uint8)
    flat = cv2.bilateralFilter(flat, 9, 30, 7)
    lab = cv2.cvtColor(flat, cv2.COLOR_BGR2LAB).astype(np.float32)
    light, chroma = lab[..., 0], np.hypot(lab[..., 1] - 128, lab[..., 2] - 128)
    ink = ((light < 205) | (chroma > 16)) & inside

    if kind == 'line':
        shape = (light < 175) & inside
        shape = biggest(shape, 0.02)
    else:
        solid = cv2.morphologyEx(ink.astype(np.uint8), cv2.MORPH_CLOSE, disc(9)) > 0
        solid = holes_filled(biggest(solid, 0.03))
        body = cv2.morphologyEx(solid.astype(np.uint8), cv2.MORPH_OPEN, disc(31)) > 0  # without stems
        fill_light = np.median(light[body]) if body.any() else 0
        lines = (light < min(fill_light - 38, 120)) & (cv2.erode(body.astype(np.uint8), disc(5)) > 0)
        lines = cv2.morphologyEx(lines.astype(np.uint8), cv2.MORPH_OPEN, disc(3)) > 0
        shape = solid if silhouette else solid & ~lines
    smooth = cv2.GaussianBlur(shape.astype(np.float32), (0, 0), 3)
    return (np.clip((smooth - 0.5) * 4 + 0.5, 0, 1) * 255).astype(np.uint8)


def disc(d: int) -> np.ndarray:
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d, d))


def biggest(mask: np.ndarray, share: float) -> np.ndarray:
    """Drops specks: keeps the parts at least `share` as big as the biggest one."""
    n, labels, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=8)
    areas = stats[:, cv2.CC_STAT_AREA].copy()
    areas[0] = 0
    return np.isin(labels, [i for i in range(1, n) if areas[i] >= share * areas.max()])


def holes_filled(mask: np.ndarray) -> np.ndarray:
    contours, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = np.zeros(mask.shape, np.uint8)
    cv2.drawContours(out, contours, -1, 1, cv2.FILLED)
    return out > 0


def sheet(masks: dict, path: str) -> None:
    cell, cols = 300, 7
    rows = -(-len(masks) // cols)
    out = Image.new('RGB', (cols * cell, rows * cell), 'white')
    for i, (name, m) in enumerate(masks.items()):
        im = Image.fromarray(255 - m)
        im.thumbnail((cell - 20, cell - 20))
        out.paste(im, (i % cols * cell + 10, i // cols * cell + 10))
    out.save(path)


# The palette tokens (src/app/(frontend)/globals.css), and which one each motif wears.
SUN, CORAL, BLUE, MINT, LILAC = (0xFF, 0xC9, 0x28), (0xFF, 0x5A, 0x3C), (0x2F, 0x5B, 0xFF), (0x1F, 0xC7, 0x9A), (0xB9, 0xA6, 0xFF)
TILE = 640  # CSS px; the file is SCALE times as big, for sharp phone screens
SCALE = 1.5  # the file is this many times as big; soft shapes at low strength don't need more
# (motif, colour, longest side in CSS px, tilt in degrees), biggest first so the small ones fill the gaps.
# A motif that finds no room is left out.
PLACED = [
    ('butterfly', LILAC, 150, -8), ('sunflower', SUN, 138, 0), ('swash', BLUE, 128, 0), ('blue_tree', BLUE, 128, 10),
    ('cloud_tree', LILAC, 118, -12), ('pink_drop', CORAL, 116, -14), ('mint_fir', MINT, 112, 8), ('orange_tree', CORAL, 112, 12),
    ('daisy', BLUE, 108, -10), ('leaf_pair', MINT, 108, -20), ('brown_drop', LILAC, 100, 16), ('yellow_leaf', SUN, 104, -18),
    ('curl', CORAL, 100, 20), ('triangle', SUN, 92, 14), ('flourish', BLUE, 110, -14), ('balloon', MINT, 78, 20), ('spiral', MINT, 84, -10),
    ('blue_tree', MINT, 104, -24), ('daisy', CORAL, 92, 160), ('yellow_leaf', LILAC, 92, 28), ('mint_fir', BLUE, 88, -10), ('sunflower', CORAL, 84, 30),
    ('sprig', CORAL, 92, 24), ('red_flower', CORAL, 60, 12), ('ladybird', CORAL, 62, 0), ('red_flower', BLUE, 54, 160), ('spiral', SUN, 64, 14),
    ('sprig', MINT, 76, -40), ('flourish', LILAC, 92, 150), ('curl', LILAC, 80, 200), ('balloon', SUN, 52, -20), ('ladybird', CORAL, 50, 80),
    ('heart', CORAL, 24, 0), ('heart', BLUE, 20, 18), ('heart', SUN, 24, -16), ('heart', LILAC, 22, 10), ('heart', MINT, 22, -8), ('heart', CORAL, 18, 14),
    ('heart', BLUE, 20, -12), ('heart', SUN, 20, 12), ('heart', LILAC, 18, -18),
]
STEPS = 3  # levels of edge softness; fewer make a smaller file
GAP = 9  # CSS px of clear space around every motif


def turned(mask: np.ndarray, longest: int, tilt: float) -> np.ndarray:
    im = Image.fromarray(mask).rotate(tilt, expand=True, resample=Image.BICUBIC)
    im = im.crop(im.point(lambda v: 255 if v > 40 else 0).getbbox())
    k = longest * SCALE / max(im.size)
    return np.asarray(im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS))


def lay_out(masks: dict, seed: int) -> np.ndarray:
    """Packs the motifs on a square that wraps round at its edges, so the repeat has no seam."""
    n = round(TILE * SCALE)
    q = 8  # the packing works on a small copy
    small = n // q
    taken = np.zeros((small, small), np.float32)
    rng = np.random.default_rng(seed)
    rgba = np.zeros((n, n, 4), np.uint8)
    for name, colour, longest, tilt in PLACED:
        m = turned(masks[name], longest, tilt)
        h, w = m.shape
        foot = np.zeros((small, small), np.uint8)
        g = round(GAP * SCALE / q) + 1
        ys, xs = np.nonzero(m > 60)
        foot[(ys // q + g) % small, (xs // q + g) % small] = 1
        foot = cv2.dilate(foot, disc(2 * g + 1))
        foot = cv2.morphologyEx(foot, cv2.MORPH_CLOSE, disc(9)).astype(np.float32)
        # how much every wrapped position would overlap what is already there
        overlap = np.fft.irfft2(np.fft.rfft2(taken) * np.conj(np.fft.rfft2(foot)), s=(small, small))
        free = np.argwhere(overlap < 0.5)
        if not len(free):
            continue
        # of the free places, the one with the least empty space around it (tight, even packing)
        near = np.fft.irfft2(np.fft.rfft2(cv2.GaussianBlur(np.tile(taken, (3, 3)), (0, 0), 6)[small:2 * small, small:2 * small]) * np.conj(np.fft.rfft2(foot)), s=(small, small))
        score = near[free[:, 0], free[:, 1]] + rng.random(len(free)) * near.max() * 0.15
        fy, fx = free[int(np.argmax(score))]
        taken = np.maximum(taken, np.roll(foot, (fy, fx), (0, 1)))
        yy, xx = (np.arange(h) + (fy + g) * q) % n, (np.arange(w) + (fx + g) * q) % n
        at = np.ix_(yy, xx)
        bigger = m > rgba[..., 3][at]
        patch = rgba[at]
        patch[bigger, :3] = colour
        patch[..., 3] = np.maximum(patch[..., 3], m)
        rgba[at] = patch
    print(f'covered {taken.mean():.0%}')
    return rgba


if __name__ == '__main__':
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    masks = {name: cut(src, name) for name in MOTIFS}
    if '--sheet' in sys.argv:
        sheet(masks, sys.argv[sys.argv.index('--sheet') + 1])
    seed = int(sys.argv[sys.argv.index('--seed') + 1]) if '--seed' in sys.argv else 848
    rgba = lay_out(masks, seed)
    rgba[..., 3] = np.round(np.round(rgba[..., 3] / 255 * STEPS) / STEPS * 255)
    rgba[rgba[..., 3] == 0] = 0
    tile = Image.fromarray(rgba)
    out.parent.mkdir(parents=True, exist_ok=True)
    tile.save(out, 'WEBP', lossless=True, quality=100, method=6)
    print(out, tile.size, f'{out.stat().st_size / 1024:.1f} KB')
