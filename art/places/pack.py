# Makes the game's pictures of the places, and their numbers, from what places.js rendered at 16 pixels for a unit: python3 pack.py FROM TO
import json, sys
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
src, out = sys.argv[1:3]
SCALE = 16
def save(im, name):
    im.save(f'{out}/{name}.webp', quality=86, method=6, alpha_quality=90)
    return im.size
def dim(im):
    """Darker and with less color, for what looks like our own ship, so that ours stands out above it."""
    r = ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(.55)).enhance(.5)
    r.putalpha(im.getchannel('A'))
    return r
def body(place, name, look=lambda im: im):
    return save(look(Image.open(f'{src}/{place}-body.png').convert('RGBA')), name)
def light(place, layer, name, core, halo, reaches):
    """What shines, with a soft glow around it, on nothing. Its color is that of the light, all else is alpha."""
    a = Image.open(f'{src}/{place}-{layer}.png').convert('RGBA').getchannel('A')
    small = a.resize((a.width // 4, a.height // 4), Image.BOX)
    glow = sum(np.asarray(small.filter(ImageFilter.GaussianBlur(r * SCALE / 4)), np.float32) / 255 * k for r, k in reaches)
    glow = np.asarray(Image.fromarray((np.clip(glow, 0, .8) * 255).astype('uint8')).resize(a.size, Image.BICUBIC), np.float32) / 255
    solid = np.asarray(a, np.float32) / 255
    alpha = solid + glow * (1 - solid)
    rgb = (np.array(core, np.float32) * solid[..., None] + np.array(halo, np.float32) * (glow * (1 - solid))[..., None]) / np.maximum(alpha, 1e-4)[..., None]
    return save(Image.fromarray(np.dstack([rgb, alpha * 255]).round().clip(0, 255).astype('uint8'), 'RGBA'), name)
def note(name, about, size, **more):
    w, h = size
    json.dump({'about': about + ' Seen from straight above, x to the right and y down. All points and sizes but `size` and `middle` are units of space, from the middle of the place.',
      'picture': f'{name}.webp', 'size': [w, h], 'middle': [w / 2, h / 2], 'pixelsPerUnit': SCALE, **more}, open(f'{out}/{name}.json', 'w'), indent=1)
if __name__ == '__main__':
    size = body('gate', 'gate')
    light('gate', 'vein', 'gate-light', (255, 226, 184), (255, 74, 38), [(.5, .9), (1.6, 1.1), (4, 1.2)])
    note('gate', 'The Gate, dark. `gate-light.webp` is as large and goes over it, with an alpha from 0 to 1 as the Gate opens.', size, light='gate-light.webp', across=140,
      sockets=[{'x': round(60 * np.cos(np.radians(d)), 2), 'y': round(60 * np.sin(np.radians(d)), 2), 'radius': 4.5} for d in (-90, 30, 150)])
    note('station', 'The station. The core is in the cradle in the middle.', body('station', 'station'), across=66, core={'x': 0, 'y': 0, 'radius': 4.5})
    size = body('yard', 'yard')
    light('yard', 'lamp', 'yard-light', (226, 244, 255), (127, 192, 255), [(.4, .7), (1.5, .9)])
    a = Image.open(f'{src}/arm-body.png').size; body('arm', 'yard-arm')
    light('arm', 'lamp', 'yard-arm-light', (226, 244, 255), (127, 192, 255), [(.4, .7), (1.2, .9)])
    note('yard', 'The repair yard, open to the right. `yard-light.webp` goes over it while it has power. The arms are apart, so that they can move: draw `arm.picture` turned around its own middle, at each of `arms`, at `angle` (radians, clockwise, 0 is right). They may swing by `swing` to both sides, and slide along the rail by `slide`.', size, light='yard-light.webp', across=62, lamp={'x': -24.6, 'y': 0},
      arm={'picture': 'yard-arm.webp', 'light': 'yard-arm-light.webp', 'size': a, 'middle': [a[0] / 2, a[1] / 2], 'tip': 14},
      arms=[{'x': x, 'y': y, 'angle': g, 'swing': .5, 'slide': 3} for x, y, g in [(-11, -19.2, 1.2), (12, -19.2, 1.9), (-3, 19.2, -1.9), (17, 19.2, -1.75)]])
    note('wreck', 'The wreck, in two halves. The core is between them.', body('wreck', 'wreck', dim), across=88, core={'x': 0, 'y': 0, 'radius': 5})
    note('raider-camp', 'Where the raiders keep their core: in the cage in the middle.', body('raider', 'raider-camp'), across=36, core={'x': 0, 'y': 0, 'radius': 3.7})
    note('barge', 'A freighter with cargo that nobody watches.', body('barge', 'barge'), across=60)
    note('rocks', 'The quiet rocks, without the one that sleeps among them. The core drifts in the middle. At `sleeper` is room for npcs/maw-asleep.webp and maw.webp, unturned, with their origin on it.', body('rocks', 'rocks'), across=100, core={'x': 0, 'y': 0, 'radius': 5}, sleeper={'x': 28, 'y': 15, 'wide': 45, 'high': 32})
