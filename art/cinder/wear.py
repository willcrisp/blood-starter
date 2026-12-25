# Paints what years of feet, guns and leaks did to the floor: python3 wear.py LAYOUT OUT.png
# Seen from above, 40 pixels for a unit, just as the deck is rendered. Red is where the paint has gone and steel shines, green is dirt, and blue is old paint on the floor.
import json, math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, distance_transform_edt, zoom

layout = json.load(open(sys.argv[1]))
S, W, H = 40, layout['deck']['wide'], layout['deck']['deep']
size = (W * S, H * S)
rng = np.random.default_rng(7)
r = lambda a, b: float(rng.uniform(a, b))


def noise(cell, ax=1.0, detail=4):
    """Clouds from 0 to 1, with spots `cell` units large, and longer along x by `ax`."""
    out, total = np.zeros((size[1], size[0]), np.float32), 0
    for i in range(detail):
        k = 0.5 ** i
        n = rng.random((max(3, int(H / (cell * k)) + 3), max(3, int(W / (cell * k * ax)) + 3)), dtype=np.float32)
        big = np.asarray(Image.fromarray(n).resize((size[0], size[1]), Image.BICUBIC))
        out += big * k
        total += k
    out /= total
    return np.clip((out - 0.5) * 1.6 + 0.5, 0, 1)


def soft(low, high, v): t = np.clip((v - low) / (high - low), 0, 1); return t * t * (3 - 2 * t)


class Sheet:
    def __init__(self): self.im = Image.new('L', size, 0); self.d = ImageDraw.Draw(self.im)
    def line(self, pts, value, width=1): self.d.line([(x * S, y * S) for x, y in pts], fill=int(value), width=width, joint='curve')
    def dot(self, x, y, rx, ry, value): self.d.ellipse([(x - rx) * S, (y - ry) * S, (x + rx) * S, (y + ry) * S], fill=int(value))
    def array(self, blur=0):
        a = np.asarray(self.im, np.float32) / 255
        return gaussian_filter(a, blur * S) if blur else a


small = layout.get('ship') == 'ember'  # Its places are all in here, below
rooms, sockets = layout['rooms'], layout.get('sockets', {})
bays = [[29, 0, 56, 7.5], [28, 14.5, 56, 22]] if small else rooms['gun bays, upper'] + rooms['gun bays, lower']
gaps = lambda y: [((a[0] + a[2] + b[0]) / 2) for row in [sorted(w for w in layout['walls'] if w[1] == y and w[3] == 1)] for a, b in zip(row, row[1:])]
up, down = gaps(6.5), gaps(14.5)

# The ways that people run: along the hall, through each door, and to what is behind it
if small:
    ways = [([(3.2, 11), (14, 11), (24, 10.6), (31, 11)], 1.0), ([(31, 11), (35, 8.6), (44, 8), (50, 8.4), (56, 11), (69, 11)], 0.9), ([(31, 11), (35, 13.4), (44, 14), (50, 13.6), (56, 11)], 0.9), ([(49.6, 11), (56, 11)], 0.8)]
    ways += [([(21.5, 2.6), (21.5, 8), (17, 10.6), (11.5, 11)], 0.9), ([(21.5, 3), (21.5, 10), (21.5, 17.6)], 0.9), ([(21.5, 6), (24, 10), (30, 11)], 0.7), ([(23, 17.6), (29, 15.6), (36, 16.5), (42, 19)], 0.7), ([(42, 3), (40, 7.4), (33, 9.4)], 0.8), ([(42, 3), (47, 6.6), (51, 9.6)], 0.8), ([(42, 19), (47, 15.6), (51, 12.4)], 0.8)]
    ways += [([(51.8, 2.2), (51.4, 6), (52, 10)], 0.8), ([(57, 11), (61, 12.4), (65.3, 14.3)], 0.8), ([(8.8, 10), (9.6, 5), (8, 1.4)], 0.6), ([(8.8, 12), (9.6, 17), (8, 20.6)], 0.6)]
else:
    ways = [([(16, 11), (26, 11), (75, 10.8), (120, 11), (134, 11), (141, 11)], 1.0), ([(26, 10), (70, 10), (118, 10.4)], 0.6), ([(26, 12), (75, 12.2), (118, 11.8)], 0.6), ([(9.4, 11), (22, 11)], 0.8), ([(9.6, 11), (8, 14.4), (3, 14.6)], 0.8), ([(9.6, 11), (8, 7.6), (3, 7.4)], 0.8), ([(9.6, 8), (9.4, 2), (3, 1.8)], 0.6), ([(9.6, 14), (9.4, 20), (3, 20.2)], 0.6), ([(125, 16), (128, 12.5), (134, 11)], 0.6), ([(120, 9.6), (122.6, 4), (128, 1.9), (141, 2)], 0.6), ([(129.2, 11), (129.2, 3)], 0.6), ([(135.2, 12), (135.2, 19.6), (142, 19.4)], 0.6), ([(13, 11), (20.6, 14), (20.6, 18)], 0.5), ([(22, 10), (20, 3)], 0.5)]
    spots = [(g['stand'][0], g['stand'][1]) for g in layout['guns']] + [tuple(sockets['upper guns']), tuple(sockets['lower guns']), (90.5, 2.4), (87, 18.6), tuple(sockets['navigation']), (80.5, 3), tuple(layout['posts']['workshop']['stand'])]
    for x, y in spots:
        doors = up if y < 11 else down
        for door in sorted(doors, key=lambda d: abs(d - x))[:2]:
            if any((w[0] > min(x, door)) and (w[0] < max(x, door)) and w[2] == 1 and w[1] in (0, 15.5) for w in layout['walls']): continue
            side = -1 if y < 11 else 1
            ways.append(([(door + (door - x) * 0.15, 11), (door, 11 + side * 4), (door + (x - door) * 0.25, 11 + side * 6), (x, y)], 0.75))


def along(pts, t):
    """A place at t from 0 to 1 on a soft curve through the points, and its direction."""
    d = [0]
    for a, b in zip(pts, pts[1:]): d.append(d[-1] + math.dist(a, b))
    q = t * d[-1]
    i = next((k for k in range(len(pts) - 1) if q <= d[k + 1]), len(pts) - 2)
    a, b, u = pts[i], pts[i + 1], (q - d[i]) / (d[i + 1] - d[i])
    return a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, math.atan2(b[1] - a[1], b[0] - a[0]), d[-1]


trod, scratch, deep = Sheet(), Sheet(), Sheet()
for pts, much in ways:
    trod.line(pts, 255 * much, int(2.0 * S))
    length = along(pts, 0)[3]
    for _ in range(int(length * 9 * much)):
        x, y, a, _l = along(pts, r(0, 1))
        off, l, turn = rng.normal(0, 0.75), r(0.15, 1.1), a + rng.normal(0, 0.16)
        x, y = x - math.sin(a) * off, y + math.cos(a) * off
        scratch.line([(x, y), (x + math.cos(turn) * l, y + math.sin(turn) * l)], r(35, 120), 1)
    # Where cells were dragged: two long lines beside each other, that wander a little
    for _ in range(max(2, int(length / 9))):
        t0, t1 = sorted((r(0, 1), r(0, 1)))
        t1, off, p, k = min(t1, t0 + 14 / length), rng.normal(0, 0.8), r(0, 6), r(0.25, 0.42)
        for s in (-k, k):
            line = []
            for i in range(24):
                x, y, a, _l = along(pts, t0 + (t1 - t0) * i / 23)
                o = off + s + 0.18 * math.sin(p + i * 0.35)
                line.append((x - math.sin(a) * o, y + math.cos(a) * o))
            deep.line(line, r(90, 170), int(r(1, 3.4)))
for _ in range(2600):  # And everywhere else, a few
    x, y, a, l = r(0, W), r(0, H), r(0, math.pi), r(0.1, 0.7)
    scratch.line([(x, y), (x + math.cos(a) * l, y + math.sin(a) * l)], r(20, 75), 1)
for _ in range(90):  # Something heavy fell, or was turned around
    x, y, a, q, l = r(1, W - 1), r(1, H - 1), r(0, 360), r(0.4, 1.4), r(25, 90)
    deep.d.arc([(x - q) * S, (y - q) * S, (x + q) * S, (y + q) * S], a, a + l, fill=int(r(60, 130)), width=int(r(1, 3)))
for g in layout['guns']:  # Who shoots turns on their heels
    for _ in range(70):
        x, y = g['stand']; q, a = r(0.3, 1.9), r(0, 360)
        deep.d.arc([(x - q) * S, (y - q) * S, (x + q) * S, (y + q) * S], a, a + r(8, 45), fill=int(r(40, 120)), width=1)

broken = noise(0.5, 1.6)
walked = trod.array(0.55)
bare = walked * soft(0.42, 0.66, noise(0.8, 2.4)) * 0.17 + scratch.array() * 0.75 + deep.array() * soft(0.36, 0.5, broken) * 0.8
bare += soft(0.7, 0.74, noise(0.7)) * (0.1 + walked) * 0.3  # Chips

# Each kind of room has a floor of its own
yy, xx = np.mgrid[0:size[1], 0:size[0]].astype(np.float32) / S
inside = lambda b: (xx > b[0]) & (xx < b[2]) & (yy > b[1]) & (yy < b[3])
tread = Sheet()
for bx0, by0, bx1, by1 in bays:  # Small ridges against slipping, where shells are carried
    for i, x in enumerate(np.arange(bx0 + 0.2, bx1, 0.3)):
        for j, y in enumerate(np.arange(by0 + 0.2, by1, 0.3)):
            s = 0.075 if (i + j) % 2 else -0.075
            tread.line([(x - 0.075, y - s), (x + 0.075, y + s)], 150, 3)
bare += tread.array(0.012) * (0.12 + 0.16 * walked)

# Dirt: along the walls, where nobody walks, and what leaked
walls = np.zeros((size[1], size[0]), bool)
for x, y, w, d in layout['walls'] + layout['piles'] + layout['consoles'] + layout.get('engines', [layout.get('bench')]): walls[int(y * S):int((y + d) * S), int(x * S):int((x + w) * S)] = True
walls[0], walls[-1], walls[:, 0], walls[:, -1] = True, True, True, True
near = np.exp(-zoom(distance_transform_edt(~walls[::4, ::4]), 4, order=1) * 4 / S / 0.7)
clouds = noise(2.2, 1.5)
dirt = near * (0.35 + 0.6 * clouds) + soft(0.5, 0.78, clouds) * 0.38
oil = Sheet()
leaks = [(r(1, 10), r(1, 21)) for _ in range(11)] + [(g['stand'][0] + r(-6, 6), g['stand'][1] + r(-1.5, 1.5)) for g in layout['guns'] for _ in range(3)] + [(r(27, 116), r(8, 14)) for _ in range(12)] + [(r(121, 140), r(2, 20)) for _ in range(4)] + [(88.2, 4.6), (92.6, 3.3)]
if small: leaks = [(r(8.5, 13), r(1, 21)) for _ in range(8)] + [(g['stand'][0] + r(-6, 6), g['stand'][1] + r(-1.5, 1.5)) for g in layout['guns'] for _ in range(4)] + [(r(16, 55), r(8, 14)) for _ in range(9)] + [(r(58, 68), r(6, 16)) for _ in range(3)]
for x, y in leaks:
    q = r(0.25, 0.75)
    for _ in range(9): oil.dot(x + rng.normal(0, q * 0.5), y + rng.normal(0, q * 0.4), q * r(0.3, 0.8), q * r(0.3, 0.7), r(130, 215))
    for _ in range(12): z = r(0.02, 0.07); oil.dot(x + rng.normal(0, q * 1.6), y + rng.normal(0, q * 1.4), z, z, r(120, 210))
dirt += oil.array(0.05) * 0.75
soot = Sheet()
for g in layout['guns']:  # Powder smoke, below the gun
    x, y = g['pivot'][0], 0 if g['pivot'][1] < 0 else H
    soot.dot(x, y, 3.4, 2.3, 190)
for _ in range(9): soot.dot(r(16, 55) if small else r(26, 117), r(1, 21), r(0.6, 1.3), r(0.5, 1), 120)  # Old fires
dirt += soot.array(0.6) * (0.35 + clouds * 0.7)

# Old paint on the floor: lanes, bays to park things in, and arrows to the bow
paint = Sheet()
for y in (9.0, 13.0):
    for a, b in [(15.4, 32), (50, 55.6)] if small else [(25.4, 117.6)]: paint.line([(a, y), (b, y)], 255, 4)
for x in (25, 51.6) if small else (37, 56, 86, 98):
    for k in range(3): paint.d.polygon([((x + k * 1.1 + a) * S, (11 + b) * S) for a, b in [(0, -0.8), (0.42, -0.8), (1.22, 0), (0.42, 0.8), (0, 0.8), (0.8, 0)]], fill=255)
frame = lambda x0, y0, x1, y1: paint.line([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)], 255, 3)
for x, y, w, d in layout['piles']:
    frame(max(x - 0.3, 0.1), max(y - 0.3, 0.1), min(x + w + 0.3, W), min(y + d + 0.3, H - 0.1))
for p in sockets.values():  # Corners around each socket: keep this free
    x, y = p
    for sx in (-1, 1):
        for sy in (-1, 1): paint.line([(x + sx * 2, y + sy * 1.3), (x + sx * 2, y + sy * 2), (x + sx * 1.3, y + sy * 2)], 255, 5)
x0, x1 = (48.7, 54.8) if small else (86.6, 94.4)
for i in np.arange(x0, x1, 0.6): paint.d.polygon([(a * S, b * S) for a, b in [(i, 1.62), (i + 0.3, 1.62), (i + 0.1, 1.38), (i - 0.2, 1.38)]], fill=255)
for y in () if small else (5, 17): paint.d.ellipse([(16.2 - 3.9) * S, (y - 3.9) * S, (16.2 + 3.9) * S, (y + 3.9) * S], outline=255, width=4)
# The mark of the old fleet, in front of the helm: a Gate with its three sockets
gx, gy, big = (61.2, 11, 0.75) if small else (131, 11, 1)
for q, w in ((4.3 * big, 9), (3.7 * big, 4)):
    for k in range(3): paint.d.arc([(gx - q) * S, (gy - q) * S, (gx + q) * S, (gy + q) * S], k * 120 + 14, k * 120 + 106, fill=255, width=w)
for k in range(3):
    a = math.radians(k * 120); px, py = gx + 4 * big * math.cos(a), gy + 4 * big * math.sin(a)
    paint.d.ellipse([(px - 0.62 * big) * S, (py - 0.62 * big) * S, (px + 0.62 * big) * S, (py + 0.62 * big) * S], outline=255, width=6)
paint.d.polygon([((gx + a * big) * S, (gy + b * big) * S) for a, b in [(-2.2, -1.1), (2.4, 0), (-2.2, 1.1), (-1.3, 0)]], fill=255)
# Keep away from the reactor: a striped ring around it, and the sign for what is inside, at the door
fresh = Sheet()
for hx, hy in layout['reactors']['at'] if small else [layout['reactor']['at']]:
    hr = (layout['reactors'] if small else layout['reactor'])['reach']
    for k in range(36): fresh.d.arc([(hx - hr - 0.75) * S, (hy - hr - 0.75) * S, (hx + hr + 0.75) * S, (hy + hr + 0.75) * S], k * 10, k * 10 + 5, fill=255, width=14)
for x in () if small else (13.2,):
    for k in range(3): fresh.d.pieslice([(x - 1.15) * S, (11 - 1.15) * S, (x + 1.15) * S, (11 + 1.15) * S], k * 120 - 120, k * 120 - 60, fill=255)
    fresh.d.ellipse([(x - 0.4) * S, (11 - 0.4) * S, (x + 0.4) * S, (11 + 0.4) * S], fill=0); fresh.d.ellipse([(x - 0.24) * S, (11 - 0.24) * S, (x + 0.24) * S, (11 + 0.24) * S], fill=255)
painted = paint.array() * soft(0.36, 0.54, noise(0.45, 1.3)) * (1 - 0.45 * walked) * (1 - np.clip(scratch.array() + deep.array(), 0, 1))
painted = np.maximum(painted, fresh.array() * soft(0.28, 0.4, noise(0.4)) * (1 - 0.7 * np.clip(scratch.array() + deep.array(), 0, 1)))  # This one gets painted again

out = np.stack([np.clip(v, 0, 1) * 255 for v in (bare, dirt, painted)], -1).astype(np.uint8)
Image.fromarray(out).save(sys.argv[2])
