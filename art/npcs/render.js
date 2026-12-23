// Renders one of pieces.js. params: piece, out, width and height in pixels, samples, save (also a .blend and a .glb), and views:
// 'top' is the picture for the game, lit from straight above. 'hero' is one to look at. Render one of the two at a time, because their light differs.
import { start, stage, aim } from './kit.js';
import { pieces, pose } from './pieces.js';
const { piece, out, width = 900, height = 600, samples = 24, views = ['top', 'hero'], save = false } = params;
await start({ width, height, samples });
const it = pieces[piece]; let parts = it.make(); const eye = stage({ samples, flat: !views.includes('hero') });
C.scene.render.film_transparent = true;
const faces = parts.map((p) => [p.name, p.data.polygons.length]);
const extent = (obs) => { C.view_layer.update(); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const ob of obs) { const m = ob.matrix_world, b = bulk.mesh_read({ object: ob.name }).positions; for (let i = 0; i < b.length; i += 3) for (let k = 0; k < 3; k++) { const v = m[k][0] * b[i] + m[k][1] * b[i + 1] + m[k][2] * b[i + 2] + m[k][3]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } } return [lo, hi]; };
const shot = async (path, w, h) => ba.render.frame({ path, width: w, height: h, samples, engine: 'CYCLES', device: 'CPU', attach: 'none' });
const info = { units: it.units, parts: {} };
const above = async (obs, name, px) => { const [lo, hi] = extent(obs), pad = 0.12, L = hi[0] - lo[0] + pad * 2, W = hi[1] - lo[1] + pad * 2, w = Math.ceil(L * px / 2) * 2, h = Math.ceil(W * px / 2) * 2; eye.data.type = 'ORTHO'; eye.data.ortho_scale = Math.max(w, h) / px; eye.location = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, 80]; eye.rotation_euler = [0, 0, 0]; await shot(`${out}/${name}.png`, w, h); info.parts[name] = { size: [w, h], origin: [w / 2 - eye.location[0] * px, h / 2 + eye.location[1] * px] }; };
if (views.includes('top')) {
  if (it.split) { // each part alone, all at one scale
    const px = width / 40; for (const p of parts) { for (const q of parts) q.hide_render = q.name !== p.name; await above([p], p.name, px); } for (const q of parts) q.hide_render = false; info.px = px;
  } else { const [lo, hi] = extent(parts); info.px = width / (hi[0] - lo[0] + 0.24); info.length = hi[0] - lo[0]; await above(parts, piece, info.px); }
}
if (it.split) parts = pose(parts);
if (it.split && views.includes('top')) { const px = width / 40; await above(parts, `${piece}-whole`, px); info.length = info.parts[`${piece}-whole`].size[0] / px; }
if (save) { await ba.export.glb({ path: `${out}/${piece}.glb`, objects: parts.map((o) => o.name) }); await ba.session.save({ path: `${out}/${piece}.blend` }); }
if (views.includes('hero')) { const [lo, hi] = extent(parts), c = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2), r = Math.hypot(...[0, 1, 2].map((k) => hi[k] - lo[k])) / 2; eye.data.type = 'PERSP'; eye.data.lens = 60; const d = r * (params.near ?? 3.6); aim(eye, [c[0] + d * 0.62, c[1] - d * 0.52, c[2] + d * 0.58], c); await shot(`${out}/${piece}-hero.png`, width, height); }
if (views.includes('top')) fs.write(`${out}/${piece}.json`, JSON.stringify(info));
return { info, faces };
