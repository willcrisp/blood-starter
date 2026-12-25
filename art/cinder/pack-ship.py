# Makes the game's pictures of the ship from what cinder.js rendered, as far as it is there: python3 pack-ship.py FROM TO [ember]
import json, os, re, sys
from PIL import Image
src, out = sys.argv[1:3]
ember = sys.argv[3:] == ['ember']  # The small ship: its pictures are called ember-*.webp
S, W, B = 40, 13, [-42, -20, 112, 42] if ember else [-52, -20, 212, 42]
xs, files, pre = [-12, 36, 88] if ember else [-4, 49, 102, 154], [], 'ember-' if ember else ''
for i in range(len(xs) - 1):
    if not os.path.exists(f'{src}/deck-{i}.png'): continue
    im = Image.open(f'{src}/deck-{i}.png').convert('RGBA')
    n = (xs[i + 1] - xs[i]) * S
    im.crop((S, 0, S + n, im.height)).save(f'{out}/{pre}deck-{i}.webp', quality=88, method=6)
    files.append({'file': f'{pre}deck-{i}.webp', 'x': (xs[i] - xs[0]) * S, 'size': [n, im.height]})
if os.path.exists(f'{src}/door.png'): Image.open(f'{src}/door.png').convert('RGBA').save(f'{out}/door.webp', quality=92, method=6)
if os.path.exists(f'{src}/crate.png'): Image.open(f'{src}/crate.png').convert('RGBA').save(f'{out}/crate.webp', quality=92, method=6)
if os.path.exists(f'{src}/loft.png'): Image.open(f'{src}/loft.png').convert('RGBA').save(f'{out}/{pre}loft.webp', quality=90, method=6)
size = None
for k in ('closed', 'open'):
    if not os.path.exists(f'{src}/whole-{k}.png'): continue
    im = Image.open(f'{src}/whole-{k}.png').convert('RGBA'); size = im.size
    im.save(f'{out}/{pre}ship-{k}.webp', quality=88, method=6)
if ember or not all(os.path.exists(f'{src}/{f}') for f in ('extinguisher.png', 'whole-open.log', 'whole-open.png', 'deck-2.png')): sys.exit()
Image.open(f'{src}/extinguisher.png').convert('RGBa').resize((160, 160), Image.LANCZOS).convert('RGBA').save(f'{out}/extinguisher.webp', quality=92, method=6)
noz = json.loads(re.search(r'"nozzles":(\[.*?\])', open(f'{src}/whole-open.log').read()).group(1))
json.dump({'about': "The Cinder from straight above, bow to the right. Places are in units of the game, as in layout.json. Pixel = (unit - from) * scale.",
  'deck': {'scale': S, 'from': [-4, -8], 'to': [154, 30], 'size': [6320, 1520], 'zeroAt': [4 * S, 8 * S], 'pieces': files},
  'whole': {'scale': W, 'from': B[:2], 'to': B[2:], 'size': list(size), 'zeroAt': [-B[0] * W, -B[1] * W], 'closed': 'ship-closed.webp', 'open': 'ship-open.webp'},
  'nozzles': [{'x': n['x'], 'y': n['y'], 'half': n['half']} for n in noz],
  'extinguisher': {'file': 'extinguisher.webp', 'scale': 80, 'size': [160, 160], 'pivot': [80, 80], 'about': 'Its handle points right. The six in the rack are part of the deck picture.'}},
  open(f'{out}/ship.json', 'w'), indent=2)
