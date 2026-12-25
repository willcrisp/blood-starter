# Makes the game's pictures of the guns from what gun.js rendered: python3 pack.py FROM TO. With names of other guns after that, such as rail, only those
import json, sys
import numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1:3]
W, H, N, SCALE = 672, 304, 8, 80
small = lambda name: Image.open(f'{src}/{name}.png').convert('RGBa').resize((W, H), Image.LANCZOS).convert('RGBA')
if sys.argv[3:]:
    for name in sys.argv[3:]:
        # The cannon has 60 pixels for a unit, and those that have changed have a larger frame
        W, H = (1176, 480) if name.startswith('cannon') else (896, 384) if name[-2:] in ('-1', '-2') else (672, 304)
        name = name.replace('gatling', 'base')
        small(name).save(f'{out}/gun-{name}.webp', quality=92, method=6)
    sys.exit()
small('base').save(f'{out}/gun-base.webp', quality=92, method=6)
# How a hot barrel looks, from cool to white
AT = [0, .2, .45, .7, .88, 1]
RAMP = np.array([[70, 0, 0], [150, 8, 4], [235, 40, 14], [255, 120, 40], [255, 215, 140], [255, 250, 235]], float)
barrels, hot = Image.new('RGBA', (W * N, H)), Image.new('RGBA', (W * N, H))
for i in range(N):
    barrels.paste(small(f'barrels-{i}'), (W * i, 0))
    raw = Image.open(f'{src}/hot-{i}.png').convert('RGBA').convert('RGBa').resize((W, H), Image.LANCZOS)
    a = np.asarray(raw).astype(float) / 255
    heat, cover = a[..., 0], a[..., 3]
    t = np.clip(heat / np.maximum(cover, 1e-3), 0, 1) * (cover > .01)
    body = np.stack([np.interp(t, AT, RAMP[:, c]) for c in range(3)], -1)
    solid = np.clip(t / .55, 0, 1) ** 1.2 * cover * .96
    # A soft glow around it, under the barrels themselves
    glow = Image.fromarray((np.clip(heat, 0, 1) ** 1.6 * 255).astype('uint8'))
    g = sum(np.asarray(glow.filter(ImageFilter.GaussianBlur(r))).astype(float) / 255 * k for r, k in [(5, .3), (14, .4)])
    g = np.clip(g, 0, .6)
    x = np.arange(W)[None, :]; g = g * np.clip((W - 1 - x) / 14, 0, 1)
    alpha = solid + g * (1 - solid)
    rgb = (body * solid[..., None] + np.array([255, 52, 18.]) * (g * (1 - solid))[..., None]) / np.maximum(alpha, 1e-4)[..., None]
    hot.paste(Image.fromarray(np.dstack([rgb, alpha * 255]).round().clip(0, 255).astype('uint8'), 'RGBA'), (W * i, 0))
barrels.save(f'{out}/gun-barrels.webp', quality=92, method=6)
hot.save(f'{out}/gun-hot.webp', quality=92, method=6)
json.dump({'about': 'The Gatling cannon from straight above, pointing right. Draw base, then barrels, then hot (its alpha times the heat). The sheets have 8 frames side by side that loop; together they are a sixth of a turn.',
  'frame': [W, H], 'frames': N, 'pivot': [W // 2, H // 2], 'pixelsPerUnit': SCALE, 'muzzle': 4,
  'pictures': {'base': 'gun-base.webp', 'barrels': 'gun-barrels.webp', 'hot': 'gun-hot.webp'}}, open(f'{out}/gun.json', 'w'), indent=2)
