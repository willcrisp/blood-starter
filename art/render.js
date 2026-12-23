// Makes the pictures and the 3D files of the pieces in `params.only`, or of all. Run it with scripts/art.sh.
import * as all from './pieces/index.js';
import { TILE, aim, clear_edge, extent, ground, studio } from './iso.js';

const { out, only = [], scale = 2, samples = 64 } = params;
const names = only.length ? only : Object.keys(all);
const unknown = names.filter((name) => !all[name]);
if (unknown.length) throw new Error(`There is no piece ${unknown.join(', ')}. There are: ${Object.keys(all).join(', ')}`);

const MARGIN = 6;
const even = (n) => Math.ceil(n / 2) * 2;
const list = fs.exists(`${out}/pieces.json`) ? JSON.parse(fs.read(`${out}/pieces.json`)).pieces : {};

for (const name of names) {
  const { make, turns = 1, shadow = true } = all[name];
  await studio({ samples });
  const parts = make();
  await ba.export.glb({ path: `${out}/${name}.glb`, objects: parts.map((ob) => ob.name) });

  // A handle to turn it by. The page counts angles from x towards y, with y down, so it turns the other way around here.
  const pivot = D.objects.new('pivot', null);
  C.scene.collection.objects.link(pivot);
  for (const ob of parts) ob.parent = pivot;
  const turn = (i) => { pivot.rotation_euler = [0, 0, (-i / turns) * 2 * Math.PI]; };

  // All directions get a picture of the same size, or the piece would jump when it turns.
  let room = [0, 0, 0, 0];
  for (let i = 0; i < turns; i++) {
    turn(i);
    room = extent(parts, shadow).map((v, k) => Math.max(v, room[k]));
  }
  const [left, right, up, down] = room.map((v) => even(v + MARGIN));
  const size = { width: left + right, height: up + down, ax: left, ay: up };
  aim(size, scale);
  if (shadow) ground();

  const files = [];
  for (let i = 0; i < turns; i++) {
    turn(i);
    const file = turns > 1 ? `${name}-${i}.png` : `${name}.png`;
    await ba.render.frame({ path: `${out}/${file}`, device: 'CPU', attach: 'none' });
    await clear_edge(`${out}/${file}`);
    files.push(file);
  }
  list[name] = { ...size, files };
}

const sorted = Object.fromEntries(Object.entries(list).sort(([a], [b]) => (a < b ? -1 : 1)));
fs.write(`${out}/pieces.json`, `${JSON.stringify({ tile: TILE, scale, pieces: sorted }, null, 2)}\n`);
return { made: names };
