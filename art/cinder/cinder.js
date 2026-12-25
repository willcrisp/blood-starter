// The Cinder: the battlecruiser, long and narrow, around the deck of layout.json. With ../ember/layout.json, the small ship for three out of the same parts, whose own ones are in ../ember/ember.js. With the roof off (`open`) for the game, or on.
// What the floors look like is in the picture from wear.py (`wear`), and what lies around in clutter.js.
// x and y of the layout are units of the game; G turns them into places here, X does it for x alone. The bow points along x.
import { furnish } from './clutter.js';
import { emberHull, emberRooms } from '../ember/ember.js';
const { out, layout, wear = '', piece = '', width = 1920, height = 1080, samples = 48, engine = 'CYCLES', open = true, shots = [], save = '' } = params;
await ba.session.reset({ width, height, fps: 24 });
await ba.session.reset({ width, height, fps: 24 });
for (const ob of Array.from(D.objects)) D.objects.remove(ob);
const scene = C.scene;
const { PI, cos, sin, max, min, hypot, floor, round, abs } = Math;
const U = 0.42, { wide: WIDE, deep: DEEP, bow: BOW, hullWall: THICK } = layout.deck;
let seed = 21;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const between = (a, b) => a + (b - a) * rnd();
const pick = (l) => l[floor(rnd() * l.length)];
const linear = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });

// ---------- materials
const slots = [], slot = {};
function reg(key, mat) { slot[key] = slots.length; slots.push(mat); }
/** Plates with seams, dirt and chipped paint, projected from the side that a face looks to. */
function armor(key, hex, { chip = 0.0, under = '#8b8f98', rough = 0.5, metal = 0.35, seams = 1, vary = 0.22 } = {}) {
  const mat = D.materials.new(key); mat.use_nodes = true;
  const { nodes, links } = mat.node_tree, skin = nodes.get('Principled BSDF');
  const N = (t, set = {}) => { const n = nodes.new(t); for (const [k, v] of Object.entries(set)) n[k] = v; return n; };
  const J = (a, b) => links.new(a, b);
  const M = (operation, a, b) => { const n = N('ShaderNodeMath', { operation }); [a, b].forEach((v, i) => { if (v === undefined) return; if (typeof v === 'number') n.inputs[i].default_value = v; else J(v, n.inputs[i]); }); return n.outputs[0]; };
  const geo = N('ShaderNodeNewGeometry'), p = N('ShaderNodeSeparateXYZ'), nn = N('ShaderNodeSeparateXYZ');
  J(geo.outputs.get('Position'), p.inputs[0]); J(geo.outputs.get('True Normal'), nn.inputs[0]);
  const flatTop = M('GREATER_THAN', M('ABSOLUTE', nn.outputs[2]), 0.6), front = M('GREATER_THAN', M('ABSOLUTE', nn.outputs[0]), 0.75);
  const pick2 = (f, a, b) => M('ADD', M('MULTIPLY', M('SUBTRACT', 1, f), a), M('MULTIPLY', f, b));
  const uv = N('ShaderNodeCombineXYZ');
  J(pick2(front, p.outputs[0], p.outputs[1]), uv.inputs[0]); J(pick2(flatTop, p.outputs[2], p.outputs[1]), uv.inputs[1]);
  const brick = (scale, w, h, off, line) => {
    const mv = N('ShaderNodeVectorMath', { operation: 'ADD' }); mv.inputs[1].default_value = [off, off * 0.7, 0]; J(uv.outputs[0], mv.inputs[0]);
    const b = N('ShaderNodeTexBrick'); b.offset = 0.37; J(mv.outputs[0], b.inputs.get('Vector'));
    b.inputs.get('Color1').default_value = [0, 0, 0, 1]; b.inputs.get('Color2').default_value = [1, 1, 1, 1]; b.inputs.get('Mortar').default_value = [0.5, 0.5, 0.5, 1];
    b.inputs.get('Scale').default_value = scale; b.inputs.get('Brick Width').default_value = w; b.inputs.get('Row Height').default_value = h; b.inputs.get('Mortar Size').default_value = line; b.inputs.get('Mortar Smooth').default_value = 0.1;
    return b;
  };
  const b1 = brick(1, 2.3, 0.58, 0.13, 0.008), b2 = brick(1, 0.83, 0.193, 0.4, 0.004);
  const noise = (scale, detail, stretch) => { const v = N('ShaderNodeVectorMath', { operation: 'MULTIPLY' }), n = N('ShaderNodeTexNoise'); v.inputs[1].default_value = stretch; J(geo.outputs.get('Position'), v.inputs[0]); J(v.outputs[0], n.inputs.get('Vector')); n.inputs.get('Scale').default_value = scale; n.inputs.get('Detail').default_value = detail; n.inputs.get('Roughness').default_value = 0.7; return n.outputs[0]; };
  const dirt = noise(0.9, 9, [0.5, 1.4, 1.4]), fine = noise(7, 6, [0.35, 1, 1]);
  const smooth = (v, a, b, x, y) => { const m = N('ShaderNodeMapRange'); J(v, m.inputs[0]);[[1, a], [2, b], [3, x], [4, y]].forEach(([i, q]) => { m.inputs[i].default_value = q; }); return m.outputs[0]; };
  const tone = M('MULTIPLY', M('MULTIPLY', smooth(b1.outputs.get('Color'), 0, 1, 1 - vary, 1 + vary * 0.6), smooth(b2.outputs.get('Color'), 0, 1, 1 - vary * 0.45, 1 + vary * 0.4)), smooth(dirt, 0.3, 0.68, 0.55, 1.12));
  const seam = M('MAXIMUM', b1.outputs.get('Fac'), M('MULTIPLY', b2.outputs.get('Fac'), 0.3));
  const shade = M('MULTIPLY', tone, M('SUBTRACT', 1, M('MULTIPLY', seam, 0.6 * seams)));
  const base = N('ShaderNodeMix', { data_type: 'RGBA' });
  const put = (n, k, v) => { n.inputs[k].default_value = v; };
  put(base, 6, [...linear(hex), 1]); put(base, 7, [...linear(under), 1]);
  const worn = chip ? smooth(M('ADD', M('MULTIPLY', fine, 0.62), M('MULTIPLY', dirt, 0.38)), 0.6 - chip * 0.12, 0.62 - chip * 0.12, 0, 1) : null;
  if (worn) J(worn, base.inputs[0]); else put(base, 0, 0);
  const col = N('ShaderNodeVectorMath', { operation: 'SCALE' }); J(base.outputs[2], col.inputs[0]); J(shade, col.inputs.get('Scale'));
  J(col.outputs[0], skin.inputs.get('Base Color'));
  J(M('ADD', smooth(fine, 0.3, 0.7, rough - 0.12, rough + 0.14), M('MULTIPLY', b2.outputs.get('Color'), 0.08)), skin.inputs.get('Roughness'));
  put(skin, 'Metallic', metal);
  const bump = N('ShaderNodeBump'); bump.invert = true; bump.inputs.get('Strength').default_value = 0.55; bump.inputs.get('Distance').default_value = 0.02;
  J(M('ADD', seam, M('MULTIPLY', fine, 0.12)), bump.inputs.get('Height')); J(bump.outputs[0], skin.inputs.get('Normal'));
  reg(key, mat);
}
/** A floor: dark steel that has been walked on. `wear` says where it is scratched down to the metal, dirty, or painted. */
function floors(key, hex, { bare = '#8d929c', dirt = '#0b0a0a', vary = 0.16, much = 1 } = {}) {
  armor(key, hex, { rough: 0.6, metal: 0.2, seams: 0, vary });
  if (!wear) return;
  const mat = slots.at(-1), { nodes, links } = mat.node_tree, skin = nodes.get('Principled BSDF');
  const N = (t, set = {}) => { const n = nodes.new(t); for (const [k, v] of Object.entries(set)) n[k] = v; return n; };
  const geo = N('ShaderNodeNewGeometry'), map = N('ShaderNodeMapping'), im = N('ShaderNodeTexImage'), rgb = N('ShaderNodeSeparateColor');
  map.inputs.get('Location').default_value = [0.5, 0.5, 0]; map.inputs.get('Scale').default_value = [1 / (WIDE * U), 1 / (DEEP * U), 1];
  im.image = D.images.load(wear, { check_existing: true }); im.image.colorspace_settings.name = 'Non-Color'; im.extension = 'EXTEND';
  links.new(geo.outputs.get('Position'), map.inputs[0]); links.new(map.outputs[0], im.inputs[0]); links.new(im.outputs[0], rgb.inputs[0]);
  let color = skin.inputs.get('Base Color').links[0].from_socket;
  const over = (channel, to2, share) => { const k = N('ShaderNodeMath', { operation: 'MULTIPLY' }), m = N('ShaderNodeMix', { data_type: 'RGBA' }); links.new(rgb.outputs[channel], k.inputs[0]); k.inputs[1].default_value = share; links.new(k.outputs[0], m.inputs[0]); links.new(color, m.inputs[6]); m.inputs[7].default_value = [...linear(to2), 1]; color = m.outputs[2]; };
  over(2, '#a39a8a', 0.62); over(0, bare, 0.62 * much); over(1, dirt, 0.8);
  links.new(color, skin.inputs.get('Base Color'));
}
function light(key, hex, power) {
  const mat = D.materials.new(key); mat.use_nodes = true;
  const s = mat.node_tree.nodes.get('Principled BSDF');
  s.inputs.get('Base Color').default_value = [0, 0, 0, 1]; s.inputs.get('Emission Color').default_value = [...linear(hex), 1]; s.inputs.get('Emission Strength').default_value = power;
  reg(key, mat);
}
armor('hull', '#4b4f5b', { rough: 0.5 }); armor('dark', '#2e3038', { rough: 0.55 }); armor('bare', '#74767c', { rough: 0.42, metal: 0.6 });
armor('red', '#6f1a20', { chip: 0.3, under: '#5b5e66', rough: 0.44, metal: 0.15, vary: 0.16 }); armor('bone', '#d8d0c2', { chip: 0.5, under: '#5b5e66', rough: 0.5, metal: 0.05, vary: 0.1 });
armor('edge', '#7d828e', { seams: 0, rough: 0.36, metal: 0.65, vary: 0.05 }); armor('rededge', '#94393e', { chip: 0.8, under: '#8b8f98', seams: 0, rough: 0.4, vary: 0.05 });
armor('pit', '#131419', { rough: 0.7, metal: 0.2 }); armor('gun', '#5e6068', { rough: 0.38, metal: 0.7 });

floors('deck', '#262930'); floors('deck2', '#1f2127'); floors('deck3', '#2c2f36');
// A color for each kind of room, all of them dark: air is green like old copper, guns are brown, supplies are dusty, the star map and the helm are blue
floors('air1', '#252f2f'); floors('air2', '#1d2626'); floors('heat1', '#2f2625'); floors('heat2', '#251e1e'); floors('gun1', '#312a28'); floors('gun2', '#282221'); floors('dust1', '#37332b'); floors('dust2', '#2d2a24'); floors('nav1', '#222a38'); floors('nav2', '#1b2230'); floors('helm1', '#272d38'); floors('helm2', '#1f242e'); floors('floorbar', '#3b3f48');
armor('wall', '#7a7e88', { rough: 0.45, metal: 0.4, seams: 0, vary: 0.05 });
armor('bonedim', '#8d867a', { chip: 0.6, under: '#34373f', seams: 0, rough: 0.6 }); armor('well', '#07080a', { seams: 0 }); armor('air', '#56666e', { seams: 0, rough: 0.4 }); armor('fire', '#a3141c', { chip: 0.1, seams: 0, rough: 0.35, metal: 0.1 }); armor('cable', '#8e2a24', { seams: 0, rough: 0.5 });
armor('crate', '#6b5c47', { chip: 0.25, under: '#3a332b', seams: 0, rough: 0.75, metal: 0 }); armor('crate2', '#47505a', { chip: 0.5, under: '#7b7f88', seams: 0, rough: 0.55 }); armor('canvas', '#544d3f', { seams: 0, rough: 0.9, metal: 0 }); armor('canvas2', '#3f4642', { seams: 0, rough: 0.9, metal: 0 }); armor('rope', '#7a6c52', { seams: 0, rough: 0.9, metal: 0 });
armor('rubber', '#17181c', { seams: 0, rough: 0.5, metal: 0 }); armor('hose', '#5b3a2c', { seams: 0, rough: 0.6, metal: 0 }); armor('brass', '#6e5b36', { seams: 0, rough: 0.45, metal: 0.5 }); armor('paper', '#a89f8e', { seams: 0, rough: 0.9, metal: 0 }); armor('cushion', '#4a2420', { seams: 0, rough: 0.8, metal: 0 }); armor('blanket', '#4f2a26', { seams: 0, rough: 0.95, metal: 0 }); armor('rug', '#3d2226', { seams: 0, rough: 0.95, metal: 0 }); armor('rug2', '#2a2f3c', { seams: 0, rough: 0.95, metal: 0 }); armor('screen2dim', '#35506a', { seams: 0, rough: 0.5, metal: 0 });
light('rod0', '#ffcf9a', 1.5); light('rod1', '#ff6a30', 1.3); light('rod2', '#ff4a26', 0.8); light('rod3', '#c22a14', 0.35);
light('glowline', '#ff4a26', 0.6); light('screen', '#7fc0ff', 1.1); light('screen2', '#7fc0ff', 0.22); light('screen3', '#7fc0ff', 0.07);
light('window', '#ffd9a0', 5); light('white', '#bfe9ff', 5); light('drive', '#ff6a30', 3); light('core', '#ff4a26', 4); light('signal', '#ff3b30', 8);
const edgeOf = { red: 'rededge', pit: 'pit', window: 'window', white: 'white', drive: 'drive', core: 'core', signal: 'signal', glowline: 'glowline', screen: 'screen', screen2: 'screen2', screen3: 'screen3', well: 'well', deck: 'deck3', deck2: 'deck', bonedim: 'bonedim', crate: 'crate', canvas: 'canvas', canvas2: 'canvas2', rope: 'rope', rubber: 'rubber', hose: 'hose', paper: 'paper', cushion: 'cushion', blanket: 'blanket', rug: 'rug', rug2: 'rug2', brass: 'brass', screen2dim: 'screen2dim', floorbar: 'floorbar', air1: 'floorbar', air2: 'air1', heat1: 'floorbar', heat2: 'heat1', rod0: 'rod0', rod1: 'rod1', rod2: 'rod2', rod3: 'rod3', gun1: 'floorbar', gun2: 'gun1', dust1: 'floorbar', dust2: 'dust1', nav1: 'floorbar', nav2: 'nav1', helm1: 'floorbar', helm2: 'helm1' };

// ---------- one big mesh
const V = [], F = [], K = [], LID = new Set();
let isLid = false; // what comes off with the roof
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => mul3(a, 1 / (hypot(...a) || 1)), lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** Adds a face that looks away from `from`. */
function face(ids, key, from) {
  const pts = ids.map((i) => V[i]);
  let n = [0, 0, 0]; pts.forEach((p, i) => { n = add3(n, cross(p, pts[(i + 1) % pts.length])); });
  const mid = mul3(pts.reduce(add3), 1 / pts.length);
  if (isLid) LID.add(F.length);
  F.push(dot(n, sub(mid, from)) < 0 ? ids.toReversed() : ids); K.push(slot[key]);
}
const frame = (o, u, v) => { const U = unit(u), n = unit(cross(U, v)), W = cross(n, U); return { o, u: U, v: W, n }; };
const world = (x, y, z, turn = 0) => ({ o: [x, y, z], u: [cos(turn), sin(turn), 0], v: [-sin(turn), cos(turn), 0], n: [0, 0, 1] });
const to = (f, a, b, h) => add3(add3(f.o, mul3(f.u, a)), add3(mul3(f.v, b), mul3(f.n, h)));
const shift = (f, a, b, h = 0) => ({ ...f, o: to(f, a, b, h) });
/** A block on a frame: `poly` in its plane, `h` high, its top smaller by `inset`. The slope gets the color of a worn edge. */
function block(f, poly, h, key, inset = 0.02, top = 1) {
  const n = poly.length, c = [poly.reduce((s, p) => s + p[0], 0) / n, poly.reduce((s, p) => s + p[1], 0) / n], at = V.length;
  const rim = max(h - inset, h * 0.4), small = poly.map(([a, b]) => { const d = hypot(a - c[0], b - c[1]) || 1, k = max(0, 1 - (inset * 1.3) / d) * top; return [c[0] + (a - c[0]) * k, c[1] + (b - c[1]) * k]; });
  const mid = poly.map(([a, b]) => [c[0] + (a - c[0]) * (1 + (top - 1) * rim / h), c[1] + (b - c[1]) * (1 + (top - 1) * rim / h)]);
  for (const p of poly) V.push(to(f, ...p, -0.02)); for (const p of mid) V.push(to(f, ...p, rim)); for (const p of small) V.push(to(f, ...p, h));
  const from = to(f, ...c, h / 2), r = [...Array(n).keys()];
  face(r.map((i) => at + i), key, from); face(r.map((i) => at + 2 * n + i), key, from);
  for (const i of r) { const j = (i + 1) % n; face([at + i, at + j, at + n + j, at + n + i], key, from); face([at + n + i, at + n + j, at + 2 * n + j, at + 2 * n + i], edgeOf[key] ?? 'edge', from); }
}
const rect = (l, w, k = 0) => (k ? [[-l / 2 + k, -w / 2], [l / 2 - k, -w / 2], [l / 2, -w / 2 + k], [l / 2, w / 2 - k], [l / 2 - k, w / 2], [-l / 2 + k, w / 2], [-l / 2, w / 2 - k], [-l / 2, -w / 2 + k]] : [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]]);
const disk = (r, n = 12, turn = 0) => [...Array(n).keys()].map((i) => [r * cos(turn + (i / n) * 2 * PI), r * sin(turn + (i / n) * 2 * PI)]);
/** A tube between two points, thick at places along it: [[t, r], ...]. */
function tube(a, b, rs, key, n = 10, end = key) {
  const u = unit(sub(b, a)), v = unit(cross(u, abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), w = cross(u, v), at = V.length;
  for (const [t, r] of rs) { const o = lerp(a, b, t); for (let i = 0; i < n; i++) { const q = (i / n) * 2 * PI; V.push(add3(o, add3(mul3(v, r * cos(q)), mul3(w, r * sin(q))))); } }
  const m = rs.length;
  for (let s = 0; s < m - 1; s++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; const same = abs(rs[s][0] - rs[s + 1][0]) < 1e-4; const o = lerp(a, b, (rs[s][0] + rs[s + 1][0]) / 2); face([at + s * n + i, at + s * n + j, at + (s + 1) * n + j, at + (s + 1) * n + i], key, same ? sub(o, mul3(u, rs[s + 1][1] < rs[s][1] ? 1 : -1)) : o); }
  const all = [...Array(n).keys()]; face(all.map((i) => at + i), key, add3(a, u)); face(all.map((i) => at + (m - 1) * n + i), end, sub(b, u));
}

/** A hull from cross sections: [x, [[y, z], ...]], all with the same number of corners. */
function loft(sections, keys, { cap = 'dark' } = {}) {
  const n = sections[0][1].length, at = V.length;
  const mid = sections.map(([x, p]) => [x, p.reduce((s, q) => s + q[0], 0) / n, p.reduce((s, q) => s + q[1], 0) / n]);
  for (const [x, p] of sections) for (const [y, z] of p) V.push([x, y, z]);
  for (let s = 0; s < sections.length - 1; s++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; face([at + s * n + k, at + s * n + j, at + (s + 1) * n + j, at + (s + 1) * n + k], typeof keys === 'string' ? keys : keys[k], lerp(mid[s], mid[s + 1], 0.5)); }
  const all = [...Array(n).keys()], L = sections.length - 1;
  face(all.map((k) => at + k), cap, mid[1]); face(all.map((k) => at + L * n + k), cap, mid[L - 1]);
  return { sections, n, x0: sections[0][0], x1: sections[L][0] };
}
/** A place on side k of a hull: at x, and t from one corner to the next. */
function spot(hull, k, x, t = 0.5) {
  const S = hull.sections; let s = 0; while (s < S.length - 2 && x > S[s + 1][0]) s++;
  const q = min(1, max(0, (x - S[s][0]) / (S[s + 1][0] - S[s][0]))), j = (k + 1) % hull.n;
  const P = (i, tt) => { const a = S[i][1][k], b = S[i][1][j]; return [S[i][0], a[0] + (b[0] - a[0]) * tt, a[1] + (b[1] - a[1]) * tt]; };
  const o = lerp(P(s, t), P(s + 1, t), q), u = sub(P(s + 1, t), P(s, t)), a = lerp(P(s, 0), P(s + 1, 0), q), b = lerp(P(s, 1), P(s + 1, 1), q);
  const c = lerp([S[s][0], ...S[s][1].reduce((m, p) => [m[0] + p[0] / hull.n, m[1] + p[1] / hull.n], [0, 0])], [S[s + 1][0], ...S[s + 1][1].reduce((m, p) => [m[0] + p[0] / hull.n, m[1] + p[1] / hull.n], [0, 0])], q);
  let f = frame(o, u, sub(b, a)); if (dot(f.n, sub(o, c)) < 0) f = frame(o, u, sub(a, b));
  return { ...f, len: hypot(...sub(b, a)) };
}
/** Covers side k with plates in rows, and puts small things on some of them. */
function plate(hull, k, x0, x1, rows, mats, { skip = 0.14, thick = [0.03, 0.1], long = [0.5, 1.7], fill = 0.94, busy = 0.5, lights = 0.2 } = {}) {
  const twin = seed;
  for (let r = 0; r < rows; r++) {
    let x = x0;
    while (x < x1 - 0.15) {
      const l = min(between(...long), x1 - x), f = spot(hull, k, x + l / 2, (r + 0.5) / rows), w = (f.len / rows) * fill; x += l;
      if (rnd() < skip || w < 0.06) continue;
      const h = between(...thick), key = typeof mats === 'function' ? mats(x - l / 2, r) : pick(mats), q = min(l, w);
      block(f, rect(l * 0.965, w, rnd() < 0.4 ? q * between(0.12, 0.28) : 0), h, key, 0.014);
      const g = shift(f, 0, 0, h), what = rnd();
      if (what < busy * 0.35) { const c = round(between(3, 6)), d = min(0.085, (l * 0.5) / c); for (let i = 0; i < c; i++) block(shift(g, (i - (c - 1) / 2) * d + between(0, 0) , 0), [[-d * 0.25 - w * 0.08, -w * 0.28], [d * 0.25 - w * 0.08, -w * 0.28], [d * 0.25 + w * 0.08, w * 0.28], [-d * 0.25 + w * 0.08, w * 0.28]], 0.012, 'pit', 0.002); }
      else if (what < busy * 0.62) block(shift(g, between(-0.2, 0.2) * l, between(-0.15, 0.15) * w), rect(l * between(0.2, 0.45), w * between(0.3, 0.5), 0.03), 0.03, pick(['dark', 'hull', 'bare']), 0.01);
      else if (what < busy) { const c = round(between(2, 4)); for (let i = 0; i < c; i++) block(shift(g, (i - (c - 1) / 2) * 0.15, w * 0.2), rect(0.08, 0.05), 0.025, 'gun', 0.008); }
      if (rnd() < lights) { const c = round(between(2, 6)); for (let i = 0; i < c; i++) if (rnd() < 0.8) block(shift(g, (i - (c - 1) / 2) * 0.1, -w * 0.26), rect(0.055, 0.03), 0.008, rnd() < 0.85 ? 'window' : 'white', 0.001); }
    }
  }
  return twin;
}
const flipY = (p) => p.map(([y, z]) => [-y, z]);
/** A turret with its barrels, `s` large. */
function turret(f, s, aim = 0, barrels = 3) {
  const c = cos(aim), q = sin(aim), g = { ...f, u: add3(mul3(f.u, c), mul3(f.v, q)), v: add3(mul3(f.u, -q), mul3(f.v, c)) };
  block(f, disk(0.62 * s, 16), 0.12 * s, 'dark', 0.03 * s); const b = shift(g, 0, 0, 0.12 * s);
  block(b, [[-0.75, -0.42], [-0.35, -0.6], [0.4, -0.55], [0.68, -0.34], [0.68, 0.34], [0.4, 0.55], [-0.35, 0.6], [-0.75, 0.42]].map(([x, y]) => [x * s, y * s]), 0.34 * s, 'gun', 0.07 * s, 0.84);
  block(shift(b, -0.18 * s, 0, 0.34 * s), rect(0.55 * s, 0.6 * s, 0.1 * s), 0.09 * s, 'red', 0.02 * s); block(shift(b, -0.7 * s, 0, 0.05), rect(0.3 * s, 0.6 * s, 0.05 * s), 0.24 * s, 'dark', 0.03 * s);
  for (let i = 0; i < barrels; i++) { const y = (i - (barrels - 1) / 2) * 0.27 * s, a = to(b, 0.5 * s, y, 0.19 * s), e = to(b, 2.05 * s, y, 0.27 * s); tube(a, e, [[0, 0.1 * s], [0.28, 0.1 * s], [0.3, 0.062 * s], [0.84, 0.052 * s], [0.85, 0.078 * s], [1, 0.074 * s]], 'gun', 10, 'pit'); }
}
/** Does it on both sides, the same way. */
function both(fn) { const s = seed; fn(1); seed = s; fn(-1); }

// ---------- places
const { walls: WALLS, guns: GUNS, sockets, posts, extinguishers } = layout;
const FLOOR = 0.03, HIGH = 0.95, INNER = 0.8, top0 = 0.034;
const X = (x) => (x - WIDE / 2) * U, G = ([x, y]) => [X(x), (DEEP / 2 - y) * U];
const DECK = [[0, 0], [WIDE - BOW, 0], [WIDE, BOW], [WIDE, DEEP - BOW], [WIDE - BOW, DEEP], [0, DEEP]];
const tones = ['hull', 'hull', 'hull', 'dark', 'bare'];

// ---------- the hull
const prof = (w, zt, zs, zl, zb, top = 0.5, keel = 0.45) => [[-w * top, zt], [w * top, zt], [w, zs], [w, zl], [w * keel, zb], [-w * keel, zb], [-w, zl], [-w, zs]];
const NOZZLES = [];
if (layout.ship === 'ember') emberHull({ block, tube, loft, plate, spot, shift, world, frame, rect, disk, both, prof, rnd, pick, turret, unit, X, G, U, GUNS, NOZZLES, WIDE, DEEP, tones, lid: (on) => { isLid = on; } });
else {
const main = loft([
  [X(-16), prof(4.9, 1.05, 0.4, -0.9, -2.3, 0.84)], [X(-2), prof(5.75, 0.93, 0.35, -1, -2.6, 0.885)], [X(40), prof(5.8, 0.93, 0.35, -1, -2.8, 0.88)], [X(100), prof(5.75, 0.93, 0.35, -0.95, -2.5, 0.885)],
  [X(136), prof(5.55, 0.93, 0.35, -0.8, -2.1, 0.915)], [X(144), prof(4.9, 0.9, 0.3, -0.7, -1.8, 0.9)], [X(154), prof(2.6, 0.7, 0.2, -0.6, -1.4, 0.8)],
], ['hull', 'hull', 'hull', 'dark', 'dark', 'dark', 'hull', 'hull']);
// Which stretches are red: around the guns, so that one finds them from outside
const redAt = (x) => { const u = x / U + WIDE / 2; return u < 8 || GUNS.some((g) => abs(g.pivot[0] - u) < 8) || u > 128; };
both((s) => {
  const [slope, side, low] = s > 0 ? [1, 2, 3] : [7, 6, 5];
  plate(main, slope, X(-15), X(141), 1, (x) => (redAt(x) ? (rnd() < 0.85 ? 'red' : 'dark') : pick(tones)), { thick: [0.03, 0.09], long: [0.8, 2.4], skip: 0.08, lights: 0.16, fill: 0.86, busy: 0.6 });
  plate(main, side, X(-15), X(146), 2, tones, { lights: 0.5, thick: [0.04, 0.14] });
  plate(main, low, X(-15), X(146), 3, ['dark', 'dark', 'bare', 'hull'], { thick: [0.03, 0.12], skip: 0.3, long: [0.8, 2.6] });
});
plate(main, 0, X(-15.5), X(-1.6), 5, () => 'red', { long: [1.4, 3], skip: 0.1 });
// Where the guns stand: round shelves on the side of the hull. The game draws the guns themselves
for (const { pivot: [x, y] } of GUNS) {
  const [gx, gy] = G([x, y]), s = gy > 0 ? 1 : -1, w = world(gx, gy, 0);
  block(shift(w, 0, 0, -0.5), [[-3.6, -s * 0.5], [-2.0, s * 1.25], [-1.1, s * 2.05], [1.1, s * 2.05], [2.0, s * 1.25], [3.6, -s * 0.5]].map(([a, b]) => [a * U, b * U]), 1.38, 'hull', 0.1);
  block(shift(w, 0, 0, 0.88), disk(1.85 * U, 28), 0.06, 'dark', 0.03); block(shift(w, 0, 0, 0.94), disk(1.6 * U, 28), 0.03, 'pit', 0.005);
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 2 * PI; block(shift(w, cos(a) * 1.72 * U, sin(a) * 1.72 * U, 0.94), disk(0.06 * U, 6), 0.03, 'edge', 0.005); }
}

// The split bow, and the great gun that lies between its halves
both((s) => {
  const P = (x, inn, o, zt, zs, zl, zb) => { const w = o - inn; return [X(x), [[inn, zt], [inn + w * 0.62, zt], [o, zs], [o, zl], [inn + w * 0.6, zb], [inn, zb]].map(([a, b]) => [a * s, b])]; };
  const h = loft([P(137, 1.1, 5.45, 0.9, 0.35, -0.75, -2.0), P(148, 1.1, 5.2, 0.92, 0.35, -0.7, -1.9), P(163, 1.12, 4.3, 0.86, 0.3, -0.65, -1.6), P(182, 1.1, 3.35, 0.62, 0.2, -0.55, -1.2), P(198, 1.0, 2.35, 0.3, 0.05, -0.42, -0.8), P(207, 0.95, 1.4, 0.05, -0.08, -0.32, -0.45)], ['hull', 'hull', 'hull', 'dark', 'dark', 'dark']);
  plate(h, 0, X(153), X(204), 2, (x) => (x > X(176) && x < X(198) ? 'red' : 'hull'), { lights: 0.1, long: [1.4, 3.6] });
  plate(h, 1, X(146), X(204), 2, (x, r) => (r === 0 && x < X(190) ? 'red' : pick(tones)), { thick: [0.03, 0.1], long: [0.7, 2.2] });
  plate(h, 2, X(146), X(203), 2, tones, { lights: 0.4 }); plate(h, 3, X(146), X(202), 3, ['dark', 'bare', 'dark'], { skip: 0.22 }); plate(h, 5, X(154), X(202), 2, ['dark', 'gun'], { skip: 0.3 });
  // Its stripes, in bone
  for (let x = 184; x < 197; x += 2.6) { const f = spot(h, 1, X(x), 0.5); block(shift(f, 0, 0, 0.1), [[-0.42, -f.len * 0.42], [0.02, -f.len * 0.42], [0.42, f.len * 0.42], [-0.02, f.len * 0.42]], 0.04, 'bone', 0.012); }
  // Cheeks that lie over it
  const c = loft([P(150, 3.0, 5.62, 0.98, 0.5, -0.6, -1.2), P(158, 3.0, 5.3, 1.0, 0.5, -0.6, -1.2), P(168, 2.9, 4.5, 0.86, 0.4, -0.5, -0.9), P(172, 3.0, 3.9, 0.7, 0.25, -0.4, -0.7)], ['red', 'red', 'hull', 'dark', 'dark', 'dark']);
  plate(c, 0, X(150.5), X(170), 2, () => 'red', { fill: 0.88, busy: 0.7 }); plate(c, 1, X(150.5), X(170), 1, () => 'red', { fill: 0.86, busy: 0.7 }); plate(c, 2, X(150.5), X(170), 2, tones, { lights: 0.5 });
});
{
  const [a, b, z] = [X(152), X(198), -0.05];
  tube([a, 0, z], [b, 0, z - 0.1], [[0, 0.98], [0.24, 0.98], [0.25, 0.76], [0.6, 0.72], [0.61, 0.6], [1, 0.5]], 'gun', 18, 'pit');
  for (let i = 0; i < 17; i++) { const x = a + 0.7 + i * 1.08, t = (x - a) / (b - a), r = t < 0.24 ? 1.06 : t < 0.6 ? 0.9 : 0.72; tube([x, 0, z - 0.1 * t], [x + 0.46, 0, z - 0.1 * t], [[0, r * 0.94], [0.15, r], [0.85, r], [1, r * 0.94]], i % 4 === 1 ? 'red' : 'dark', 18); }
  tube([b - 0.1, 0, z - 0.1], [b + 1.5, 0, z - 0.1], [[0, 0.66], [0.2, 0.76], [0.85, 0.76], [1, 0.64]], 'bare', 8, 'pit');
  for (const x of [158, 170, 182, 193]) block(world(X(x), 0, -0.85), rect(0.7, 2.6), 0.4, 'dark', 0.05);
}

// ---------- engines
{
  const E = loft([[X(-41), prof(3.9, 1.7, 0.8, -0.9, -2.1, 0.66, 0.6)], [X(-38), prof(4.4, 2.0, 0.95, -1.05, -2.5, 0.66, 0.6)], [X(-22), prof(4.75, 2.0, 0.95, -1.05, -2.6, 0.66, 0.6)], [X(-14), prof(4.5, 1.5, 0.7, -0.9, -2.3, 0.7, 0.6)]], 'dark');
  for (const k of [0, 1, 2, 3, 4, 5, 6, 7]) plate(E, k, X(-40.5), X(-14.5), k % 4 === 0 ? 5 : 2, ['dark', 'dark', 'hull'], { long: [1.2, 3.4], thick: [0.04, 0.16], lights: 0.05 });
  // Ribs that cool it
  for (let i = 0; i < 9; i++) block(world(X(-34) + i * 0.62, 0, 1.98), rect(0.2, 2.6, 0.05), 0.24, i % 4 === 0 ? 'red' : 'gun', 0.03);
  const nozzle = (x, y, z, r) => { tube([x, y, z], [x - 1.25 * r, y, z], [[0, r * 0.8], [0.35, r * 0.93], [0.9, r * 1.02], [1, r * 0.98]], 'gun', 22, 'pit'); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; tube([x - 0.2, y + cos(a) * r * 0.98, z + sin(a) * r * 0.98], [x - 1.2 * r, y + cos(a) * r * 1.08, z + sin(a) * r * 1.08], [[0, 0.08], [1, 0.055]], 'dark', 6); } tube([x - 1.24 * r, y, z], [x - 1.29 * r, y, z], [[0, r * 0.82], [1, r * 0.76]], 'drive', 24); NOZZLES.push({ x: round((x - 1.29 * r) / U * 100 + WIDE * 50) / 100, y: round((DEEP / 2 - y / U) * 100) / 100, half: round(r / U * 100) / 100 }); };
  for (const y of [-2.45, 0, 2.45]) nozzle(X(-40.6), y, -0.1, 1.05);
  both((s) => {
    const P = (x, w, h) => [X(x), disk(1, 8, PI / 8).map(([a, b]) => [(6.3 + a * w) * s, -0.2 + b * h])];
    const pod = loft([P(-44, 1.05, 1.05), P(-41, 1.32, 1.32), P(-24, 1.42, 1.42), P(-12, 1.1, 1.1), P(-3, 0.45, 0.5)], 'hull', { cap: 'red' });
    for (let k = 0; k < 8; k++) plate(pod, k, X(-43), X(-5), 1, (x) => (x > X(-19) ? 'red' : pick(tones)), { fill: 0.9, long: [0.7, 1.9], thick: [0.03, 0.1], lights: 0.12 });
    for (const x of [-39, -37, -35]) tube([X(x), s * 6.3, -0.2], [X(x + 1), s * 6.3, -0.2], [[0, 1.46], [0.2, 1.54], [0.8, 1.54], [1, 1.46]], 'dark', 8);
    nozzle(X(-43.8), s * 6.3, -0.2, 0.95);
    const w = (y0, y1, a, b, c, d) => [[y0, a], [y1, b], [y1, c], [y0, d]].map(([y, z]) => [y * s, z]);
    const wing = loft([[X(-37), w(3.6, 5.6, 0.2, 0.15, -0.5, -0.7)], [X(-23), w(3.6, 5.6, 0.6, 0.35, -0.6, -0.9)], [X(-16), w(3.6, 5.4, 0.35, 0.0, -0.4, -0.7)]], 'dark');
    plate(wing, 0, X(-36), X(-17), 2, tones, { long: [0.6, 1.6] });
    // Swept fins
    const fin = (y0, z0, dy, dz, l, key) => { const f = frame([X(-26), s * y0, z0], [1, 0, 0], unit([0, s * dy, dz])); block(shift(f, 0, 0, -0.08), [[2.0, 0], [-2.6, 0], [-6.6, l], [-4.9, l], [-2.8, l * 0.66]], 0.16, key, 0.05); for (let i = 0; i < 5; i++) block(shift(f, -1.9 - i * 0.62, l * (0.2 + i * 0.12), 0.08), rect(1.2, 0.09), 0.03, 'pit', 0.004); block(shift(f, -5.4, l * 0.93, 0.08), rect(1.2, 0.2), 0.04, 'bone', 0.01); };
    fin(7.0, 0.8, 0.8, 0.6, 3.0, 'red'); fin(7.1, -1.1, 0.8, -0.6, 2.4, 'hull');
  });
}
// Below: a keel
{
  const keel = loft([[X(0), prof(1.8, -2.3, -2.6, -3.1, -3.5, 0.9, 0.6)], [X(30), prof(2.4, -2.5, -2.8, -3.6, -4.1, 0.9, 0.6)], [X(80), prof(2.1, -2.4, -2.7, -3.3, -3.7, 0.9, 0.6)], [X(110), prof(1.1, -2.1, -2.2, -2.6, -2.8, 0.9, 0.6)]], 'dark');
  both((s) => { plate(keel, s > 0 ? 2 : 6, X(1), X(108), 1, ['bare', 'dark', 'hull'], { lights: 0.6 }); plate(keel, s > 0 ? 3 : 5, X(1), X(108), 1, ['dark', 'red'], {}); });
}

// ---------- the roof, which comes off
isLid = true;
{
  const roof = loft([[X(-3), prof(5.0, 1.5, 1.1, 0.9, 0.7, 0.88)], [X(60), prof(5.12, 1.55, 1.1, 0.9, 0.7, 0.88)], [X(136), prof(5.0, 1.4, 1.05, 0.9, 0.7, 0.88)], [X(143), prof(4.4, 1.3, 1.0, 0.85, 0.7, 0.86)], [X(152), prof(2.4, 1.05, 0.85, 0.75, 0.6, 0.8)]], 'hull');
  // Calm steel, with red only in bands beside the guns, and small things in between
  plate(roof, 0, X(-2.5), X(150), 6, (x, r) => (r < 1 || r > 4 ? (redAt(x) ? 'red' : 'hull') : r === 1 || r === 4 ? 'hull' : 'dark'), { long: [1.8, 4.6], thick: [0.03, 0.09], skip: 0.22, busy: 0.4, lights: 0.12, fill: 0.95 });
  both((s) => plate(roof, s > 0 ? 1 : 7, X(-2.5), X(144), 1, ['hull', 'hull', 'dark'], { fill: 0.8, lights: 0.35, long: [1.6, 4] }));
  const ridge = loft([[X(-6), prof(2.1, 2.2, 1.85, 1.5, 1.2, 0.62)], [X(4), prof(2.6, 2.75, 2.0, 1.5, 1.2, 0.6)], [X(38), prof(2.5, 2.6, 1.9, 1.5, 1.2, 0.6)], [X(39.5), prof(2.4, 2.2, 1.8, 1.45, 1.1, 0.62)], [X(84), prof(2.2, 2.1, 1.7, 1.4, 1.1, 0.62)], [X(85.5), prof(2.1, 1.85, 1.6, 1.35, 1.0, 0.62)], [X(122), prof(1.8, 1.7, 1.5, 1.3, 1.0, 0.6)], [X(130), prof(1.2, 1.45, 1.35, 1.2, 1.0, 0.6)]], ['red', 'red', 'hull', 'dark', 'dark', 'dark', 'hull', 'red']);
  plate(ridge, 0, X(-5), X(129), 2, () => 'red', { lights: 0.05, busy: 0.4, long: [1.6, 4] });
  both((s) => { plate(ridge, s > 0 ? 1 : 7, X(-5), X(129), 1, () => (rnd() < 0.85 ? 'red' : 'dark'), { fill: 0.88, lights: 0.3, long: [0.8, 2.4] }); plate(ridge, s > 0 ? 2 : 6, X(-5), X(128), 1, ['dark', 'hull'], { lights: 0.5 }); });
  both((s) => { for (let x = 88; x < 104; x += 2.1) { const f = spot(ridge, s > 0 ? 1 : 7, X(x), 0.5); block(shift(f, 0, 0, 0.09), [[-0.3, -f.len * 0.34], [0.05, -f.len * 0.34], [0.3, f.len * 0.34], [-0.05, f.len * 0.34]], 0.03, 'bone', 0.008); } });

  // The tower, aft
  const cx = X(19), k = 1.75, T = (x, l, w, z, h, sweep, key = 'hull') => loft([[cx + (x - l / 2) * k, prof(w * 0.8 * k, z + h * 0.9, z + h * 0.5, z, z - 0.1, 0.7, 0.9)], [cx + (x + l * 0.2) * k, prof(w * k, z + h, z + h * 0.55, z, z - 0.1, 0.7, 0.9)], [cx + (x + l / 2) * k, prof(w * 0.62 * k, z + h * (1 - sweep), z + h * 0.3, z, z - 0.1, 0.7, 0.9)]], key);
  const steps = [T(0.3, 4.6, 1.25, 2.6, 1.1, 0.55), T(0, 3.3, 1.02, 3.65, 0.9, 0.4, 'red'), T(-0.2, 2.3, 0.86, 4.5, 0.85, 0.35), T(-0.3, 1.6, 1.08, 5.3, 0.5, 0.3, 'dark'), T(-0.4, 1.0, 0.55, 5.75, 0.55, 0.4, 'red')];
  steps.forEach((t, i) => {
    both((s) => { plate(t, s > 0 ? 1 : 7, t.x0 + 0.1, t.x1 - 0.1, 1, i % 2 ? ['red', 'red', 'hull'] : ['hull', 'dark'], { fill: 0.8, long: [0.5, 1.2], thick: [0.02, 0.06], lights: 0.2 }); for (let x = t.x0 + 0.2; x < t.x1 - 0.15; x += 0.14) if (rnd() < 0.7) block(spot(t, s > 0 ? 2 : 6, x, 0.4), rect(0.08, 0.06), 0.02, 'window', 0.002); });
    plate(t, 0, t.x0 + 0.1, t.x1 - 0.1, 2, ['hull', 'dark', 'bare'], { long: [0.5, 1.4], thick: [0.02, 0.06] });
  });
  for (const s of [-1, 1]) block(frame([cx + 0.52 * k, s * 0.36 * k, 5.55], [-0.35, s, 0], [0.4, 0, 1]), rect(0.62 * k, 0.1), 0.06, 'white', 0.006);
  for (const [x, y, h] of [[-0.6, 0.35, 2.2], [-0.8, -0.4, 1.6], [-0.05, 0, 1.0]]) { tube([cx + x, y, 6.2], [cx + x - 0.15, y, 6.3 + h], [[0, 0.06], [0.5, 0.035], [1, 0.015]], 'gun', 6); block(world(cx + x - 0.05, y, 6.3 + h * 0.4), rect(0.5, 0.08), 0.05, 'gun', 0.01); }
  both((s) => { tube([cx - 1.6, s * 1.3, 4.6], [cx - 3.0, s * 2.5, 5.0], [[0, 0.13], [1, 0.09]], 'gun', 8); block(frame([cx - 3.0, s * 2.5, 5.0], [0.2, s, 0.1], [0, 0, 1]), disk(0.68, 10), 0.12, 'bare', 0.03); });

  // Turrets along the back
  const upright = (f) => { const u = f.u[0] < 0 ? mul3(f.u, -1) : f.u; return { ...f, u, v: cross(f.n, u) }; }, onTop = (x) => shift(upright(spot(ridge, 0, X(x), 0.5)), 0, 0, 0.05);
  turret(onTop(47), 1.7); turret(onTop(66), 1.7); turret(onTop(112), 1.45); turret(onTop(1), 1.5, PI);
}
isLid = false;
}

// ---------- the deck
/** An outline that is larger by `by` on every side. It has to be convex and go around clockwise on the screen. */
function grow(pts, by) {
  const n = pts.length, line = (i) => { const a = pts[i], b = pts[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]), q = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; return { q, d: q[0] * a[0] + q[1] * a[1] + by }; };
  return pts.map((_, i) => { const a = line((i + n - 1) % n), b = line(i), det = a.q[0] * b.q[1] - a.q[1] * b.q[0]; return [(a.d * b.q[1] - b.d * a.q[1]) / det, (a.q[0] * b.d - b.q[0] * a.d) / det]; });
}
if (open) {
  // Everything above the floor goes, where the rooms are: each face is cut along the sides of the deck, and what is inside is dropped.
  const holes = [grow(DECK, THICK * 0.6)].map((pts) => {
    const p = pts.map(G), m = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
    return [...p.map((a, i) => { const b = p[(i + 1) % p.length]; let n = [b[1] - a[1], a[0] - b[0], 0]; if (n[0] * (m[0] - a[0]) + n[1] * (m[1] - a[1]) > 0) n = mul3(n, -1); n = unit(n); return [n, n[0] * a[0] + n[1] * a[1]]; }), [[0, 0, -1], -(FLOOR - 0.02)]];
  });
  const half = (poly, n, d, sign) => { const out = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], da = (dot(n, a) - d) * sign, db = (dot(n, b) - d) * sign; if (da >= 0) out.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) out.push(lerp(a, b, da / (da - db))); }); return out; };
  const real = (p) => { if (p.length < 3) return false; let n = [0, 0, 0]; p.forEach((a, i) => { n = add3(n, cross(sub(a, p[0]), sub(p[(i + 1) % p.length], p[0]))); }); return hypot(...n) > 1e-6; };
  const oldF = F.splice(0), oldK = K.splice(0);
  oldF.forEach((ids, f) => {
    if (LID.has(f)) return;
    const poly = ids.map((i) => V[i]);
    const touches = holes.some((h) => h.every(([n, d]) => poly.some((p) => dot(n, p) - d < -1e-6)));
    if (!touches) { F.push(ids); K.push(oldK[f]); return; }
    let parts = [poly];
    for (const h of holes) parts = parts.flatMap((p) => { const kept = []; let rest = p; for (const [n, d] of h) { const outside = half(rest, n, d, 1); if (real(outside)) kept.push(outside); rest = half(rest, n, d, -1); if (!real(rest)) break; } return kept; });
    for (const p of parts) { const at = V.length; V.push(...p); F.push(p.map((_, i) => at + i)); K.push(oldK[f]); }
  });

  const flat = world(0, 0, 0), at = (z) => world(0, 0, z);
  const box = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]].map(G);
  const put = (x, y, w, d, z, h, key, inset = 0.02) => block(at(z), box(x, y, w, d), h, key, inset);
  const ring = (p, r0, r1, z, h, key, from = 0, to2 = 1, n = 40) => { const [cx, cy] = G(p); for (let i = 0; i < n; i++) { const a = from + ((to2 - from) * i) / n, b = from + ((to2 - from) * (i + 1)) / n, P = (t, r) => [cx + cos(t * 2 * PI) * r * U, cy + sin(t * 2 * PI) * r * U]; block(at(z), [P(a, r0), P(a, r1), P(b, r1), P(b, r0)], h, key, 0); } };
  const disc = (p, r, z, h, key, inset = 0.01, n = 32) => { const [cx, cy] = G(p); block(world(cx, cy, z), disk(r * U, n), h, key, inset); };

  const clipTo = (poly, bounds) => { let p = poly.map(([x, y]) => [x, y, 0]); bounds.forEach((a, i) => { const b = bounds[(i + 1) % bounds.length], n = unit([b[1] - a[1], a[0] - b[0], 0]); p = half(p, n, n[0] * a[0] + n[1] * a[1], -1); }); return real(p) ? p.map(([x, y]) => [x, y]) : null; };
  const tiles = (x0, y0, x1, y1, w, d, keys, bounds) => { for (let x = x0; x < x1 - 0.01; x += w) for (let y = y0; y < y1 - 0.01; y += d) { const g = 0.035, a = min(x + w, x1), b = min(y + d, y1); const p = clipTo([[x + g, y + g], [a - g, y + g], [a - g, b - g], [x + g, b - g]], bounds); if (p) block(at(0.01), p.map(G), 0.02 + rnd() * 0.004, pick(keys), 0.004); } };
  const stripes = (x, y, w, d, n) => { for (let i = 0; i < n; i++) { const wide = w > d, l = (wide ? w : d) / n, s = i * l; const p = wide ? [[x + s, y + d], [x + s + l * 0.5, y + d], [x + s + l * 0.85, y], [x + s + l * 0.35, y]] : [[x, y + s], [x, y + s + l * 0.5], [x + w, y + s + l * 0.85], [x + w, y + s + l * 0.35]]; block(at(top0), p.map(G), 0.006, 'bonedim', 0); } };
  const cable = (pts) => { for (let i = 0; i < pts.length - 1; i++) { const a = [...G(pts[i]), top0 + 0.012], b = [...G(pts[i + 1]), top0 + 0.012]; for (const o of [-0.045, 0.045]) { const f = abs(a[0] - b[0]) > abs(a[1] - b[1]) ? [0, o, 0] : [o, 0, 0]; tube(add3(a, f), add3(b, f), [[0, 0.024], [1, 0.024]], o < 0 ? 'pit' : 'cable', 6); } } };
  // Floors: plates, each room in its own tone, all of them darker than the walls
  block(at(-0.1), grow(DECK, 0.7).map(G), 0.1 + FLOOR - 0.012, 'pit', 0);
  const room = ([x0, y0, x1, y1], keys, w = 2, d = 2) => { const nx = round((x1 - x0) / w), ny = max(1, round((y1 - y0) / d)); tiles(x0, y0, x1, y1, (x1 - x0) / nx, (y1 - y0) / ny, keys, DECK); };
  const { rooms } = layout;
  const small = layout.ship === 'ember';
  if (!small) {
  room(rooms.air, ['air2', 'air2', 'air1']); room(rooms.engine, ['heat1', 'heat2', 'heat2'], 1.85, 2); room([11, 7.5, 12, 14.5], ['deck3'], 1, 7); room([24, 8, 25, 14], ['deck3'], 1, 6); room([118, 8, 119, 14], ['deck3'], 1, 6); room(rooms.hall, ['deck3', 'deck3', 'deck'], 3, 1.75); room(rooms.helm, ['helm1', 'helm2', 'helm2']);
  for (const r of [...rooms['gun bays, upper'], ...rooms['gun bays, lower']]) room(r, ['gun1', 'gun1', 'gun2'], 2.15, 2.15);
  room(rooms.navigation, ['nav1', 'nav2'], 2.2, 2.15); room(rooms.supplies, ['dust1', 'dust2'], 1.8, 2.15);
  }

  // Walls between the rooms: just as wide as in the game, with worn plates along the top
  for (const [x, y, w, d] of WALLS) {
    put(x, y, w, d, 0, INNER, 'wall', 0.03);
    const wide = w > d, long = wide ? w : d, n = max(1, round(long / 2)), l = long / n;
    for (let i = 0; i < n; i++) wide ? put(x + i * l + 0.1, y + 0.2, l - 0.2, d - 0.4, INNER, 0.03, i % 3 === 1 ? 'bare' : 'red', 0.012) : put(x + 0.2, y + i * l + 0.1, w - 0.4, l - 0.2, INNER, 0.03, i % 3 === 1 ? 'bare' : 'red', 0.012);
  }
  if (!small) {
  // Doors: gaps between two walls in a row, with posts and a striped sill
  for (const y of [6.5, 14.5]) {
    const row = WALLS.filter((w) => w[1] === y && w[3] === 1).toSorted((a, b) => a[0] - b[0]);
    for (let i = 0; i < row.length - 1; i++) { const a = row[i][0] + row[i][2], b = row[i + 1][0]; tiles(a, y, b, y + 1, (b - a) / 2, 1, ['deck3'], DECK); stripes(a + 0.1, y + 0.2, b - a - 0.2, 0.6, 7); for (const x of [a - 0.7, b]) put(x, y, 0.7, 1, INNER, 0.08, 'gun', 0.025); }
  }
  for (const x of [24, 118]) { stripes(x + 0.2, 8.1, 0.6, 5.8, 8); for (const y of [7.3, 14]) put(x, y, 1, 0.7, INNER, 0.08, 'gun', 0.025); }
  stripes(11.2, 7.7, 0.6, 6.6, 9); for (const y of [6.8, 14.5]) put(11, y, 1, 0.7, INNER, 0.08, 'gun', 0.025);
  // Warm pipes along the hall
  for (const y of [7.62, 14.3]) for (const [x, , w] of WALLS.filter((q) => q[1] === (y < 11 ? 6.5 : 14.5) && q[3] === 1)) put(x + 0.4, y, w - 0.8, 0.08, top0, 0.012, 'glowline', 0);

  }
  // The hull around it
  { const wide = grow(DECK, THICK); DECK.forEach((a, i) => { const j = (i + 1) % DECK.length, b = DECK[j], c = wide[j], d = wide[i]; block(at(-0.1), [a, b, c, d].map(G), HIGH + 0.1, 'wall', 0.025); const n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 2.6)); for (let k = 0; k < n; k++) { const t0 = (k + 0.04) / n, t1 = (k + 0.96) / n, q = (u, w) => lerp(lerp(a, b, u), lerp(d, c, u), w); block(at(HIGH), [q(t0, 0.2), q(t1, 0.2), q(t1, 0.8), q(t0, 0.8)].map(G), 0.03, k % 4 === 1 ? 'bare' : k % 7 === 3 ? 'dark' : 'red', 0.012); } }); }

  const lamp = (x, y, hex, energy, z = 0.95) => { const l = D.lights.new('lamp', 'POINT'); l.energy = energy * 2.6; l.color = linear(hex); l.shadow_soft_size = 0.3; const ob = D.objects.new('lamp', l); ob.location = [...G([x, y]), z]; ob.visible_camera = false; scene.collection.objects.link(ob); };
  if (small) emberRooms({ ring, block, tube, world, shift, rect, disk, G, U, FLOOR, INNER, HIGH, top0, at, put, disc, stripes, cable, tiles, room, extinguisher, lamp, DECK, DEEP }, furnish, layout);
  else {
  // Sockets: a round plate that is sunk into the floor
  for (const p of Object.values(sockets)) { disc(p, 1.6, top0, 0.01, 'dark'); ring(p, 1.24, 1.42, top0 + 0.01, 0.01, 'gun'); disc(p, 1.18, top0 + 0.01, 0.004, 'pit', 0); }

  // The gun bays: where to stand, the arm of the gun in the wall, and shells along the hull
  for (const { pivot: [x], stand: [sx, sy] } of GUNS) {
    const up = sy < DEEP / 2, Y = (y, d) => (up ? y : DEEP - y - d);
    disc([sx, sy], 1.5, top0, 0.012, 'dark'); ring([sx, sy], 1.28, 1.42, top0 + 0.012, 0.008, 'bonedim');
    put(x - 1.3, Y(-1, 1), 2.6, 1, HIGH + 0.02, 0.1, 'gun', 0.05); put(x - 0.9, Y(0, 0.45), 1.8, 0.45, 0, 0.55, 'gun', 0.05); put(x - 0.6, Y(0.08, 0.24), 1.2, 0.24, 0.55, 0.012, 'screen', 0);
    for (const s of x === 71 ? [-1] : [-1, 1]) { const x0 = x + s * 5.2 - 1.9; // The airlock is in the way of the other one
      put(x0, Y(0, 0.75), 3.8, 0.75, 0, 0.2, 'dark', 0.03); for (let i = 0; i < 8; i++) { const [a, b] = [G([x0 + 0.3 + i * 0.46, Y(0.38, 0)]), 0]; tube([a[0], a[1], 0.2], [a[0], a[1], 0.52], [[0, 0.07], [0.7, 0.07], [1, 0.02]], i % 4 === 3 ? 'red' : 'bone', 10); } }
  }
  for (const y of [2.5, 19.5]) cable([[57.6, y], [56.4, y]]);
  cable([[60.4, 2.5], [69.3, 2.5]]); cable([[60.4, 19.5], [67.3, 19.5]]);

  // The air: two large fans in the floor
  for (const y of [5, 17]) { const p = [16.2, y], r = 3; disc(p, r + 0.5, top0, 0.012, 'dark'); disc(p, r, top0 + 0.012, 0.003, 'well', 0); for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI, [cx, cy] = G(p), P = (t, q) => [cx + cos(t) * q * U, cy + sin(t) * q * U]; block(at(top0 + 0.016), [P(a, 0.5), P(a + 0.12, r * 0.95), P(a + 0.5, r * 0.9), P(a + 0.9, 0.5)], 0.01, 'dark', 0.002); } ring(p, r, r + 0.22, top0 + 0.012, 0.03, 'gun'); disc(p, 0.65, top0 + 0.02, 0.03, 'dark', 0.01); ring(p, r * 0.64, r * 0.64 + 0.1, top0 + 0.03, 0.01, 'gun'); }
  cable([[16.2, 9.6], [16.2, 8.5]]); cable([[16.2, 12.4], [16.2, 13.5]]);

  // Supplies: extinguishers in a rack. The boxes are in clutter.js
  { const [x, y, w, d] = extinguishers; put(x, y, w, d, 0, 0.12, 'dark', 0.03); put(x, y, w, 0.2, 0, 0.62, 'gun', 0.03); const n = 6, l = w / n; for (let i = 0; i <= n; i++) put(x + i * l - (i ? (i === n ? 0.12 : 0.06) : 0), y + 0.1, 0.12, d - 0.15, 0.1, 0.3, 'gun', 0.02); for (let i = 0; i < n; i++) { const [a, b] = G([x + (i + 0.5) * l, y + 0.28]); extinguisher([a, b, 0.34], [a, b - 0.86 * U, 0.34], U); } }

  // The airlock: bare plates with stripes around them, and a hatch in the hull that crates come through
  { const [x0, y0, x1, y1] = rooms.airlock; room(rooms.airlock, ['deck3', 'deck'], 1.75, 1.6); stripes(x0 + 0.2, y0 + 0.25, x1 - x0 - 0.4, 0.5, 8); stripes(x0 + 0.2, y1 - 0.75, x1 - x0 - 0.4, 0.5, 8); for (const x of [x0 + 0.2, x1 - 0.6]) stripes(x, y0 + 0.9, 0.4, y1 - y0 - 1.8, 6);
    put(x0 + 0.9, -1, x1 - x0 - 1.8, 1, HIGH + 0.02, 0.05, 'dark', 0.03); for (const s of [0, 1]) put(x0 + 1.1 + s * 2.45, -0.85, 2.35, 0.7, HIGH + 0.07, 0.04, 'red', 0.02); for (const x of [x0 + 0.5, x1 - 0.9]) { put(x, -1, 0.4, 1.3, HIGH + 0.02, 0.12, 'gun', 0.03); put(x + 0.12, 0.02, 0.16, 0.16, HIGH + 0.14, 0.012, 'signal', 0); } }

  // The workshop: a belt that goes into the wall, a machine over its end, and a console on the hull
  { const { stand, console: [x, y, w, d], belt: [bx, by, bw, bd] } = posts.workshop; disc(stand, 1.5, top0, 0.012, 'dark'); ring(stand, 1.28, 1.42, top0 + 0.012, 0.008, 'bonedim');
    put(bx, by, bw, bd, top0, 0.02, 'well', 0); for (let i = 0; i < 8; i++) put(bx + 0.08 + i * 0.52, by + 0.22, 0.42, bd - 0.44, top0 + 0.02, 0.02, i % 2 ? 'gun' : 'dark', 0.01); for (const e of [by, by + bd - 0.18]) put(bx, e, bw, 0.18, top0, 0.1, 'bare', 0.012); put(bx - 0.14, by + 0.1, 0.24, bd - 0.2, top0, 0.07, 'gun', 0.02);
    put(bx + bw - 1.1, by - 0.35, 1.1, bd + 0.7, 0.42, 0.22, 'red', 0.03); put(bx + bw - 1.18, by - 0.1, 0.14, bd + 0.2, 0.36, 0.3, 'gun', 0.02); put(bx + bw - 0.85, by + 0.1, 0.6, bd - 0.2, 0.64, 0.03, 'dark', 0.01); for (let i = 0; i < 4; i++) put(bx + bw - 0.75, by + 0.3 + i * 0.45, 0.4, 0.16, 0.67, 0.01, 'glowline', 0);
    put(x, y, w, d, 0, 0.46, 'dark', 0.05); put(x + 0.2, y + 0.5, w - 0.4, d - 0.65, 0.46, 0.012, 'well', 0); put(x + 1.3, y + 0.56, 1.8, d - 0.8, 0.472, 0.01, 'screen', 0); for (const q of [0.3, 3.2]) put(x + q, y + 0.62, 0.9, d - 0.92, 0.472, 0.01, 'screen2', 0); for (let i = 0; i < 6; i++) put(x + 0.4 + i * 0.62, y + 0.14, 0.4, 0.2, 0.46, 0.02, i % 3 === 1 ? 'bone' : 'gun', 0.006); }
  cable([[52.5, 4.9], [52.5, 5.9], [54.6, 5.9]]);

  // Navigation: a console with the map on it, in pale light
  { const { stand, console: [x, y, w, d] } = posts.navigator; put(x, y, w, d, 0, 0.46, 'dark', 0.05); put(x + 0.25, y + 0.55, w - 0.5, d - 0.75, 0.46, 0.012, 'well', 0); put(x + w / 2 - 1.3, y + 0.62, 2.6, d - 0.89, 0.472, 0.01, 'screen', 0); for (const q of [0.5, w - 1.9]) put(x + q, y + 0.7, 1.4, d - 1.05, 0.472, 0.01, 'screen2', 0); for (let i = 0; i < 9; i++) put(x + 0.5 + i * 0.68, y + 0.16, 0.42, 0.2, 0.46, 0.02, i % 4 === 1 ? 'bone' : 'gun', 0.006); disc(stand, 1.5, top0, 0.012, 'dark'); ring(stand, 1.28, 1.42, top0 + 0.012, 0.008, 'bonedim'); }
  cable([[95.5, 19.5], [91, 19.5], [91, 21.2], [90.5, 21.2]]);

  // The helm: a round place at the wheel. The consoles of the bridge around it are in clutter.js
  { const { stand } = posts.helmsman; disc(stand, 3.6, top0, 0.01, 'dark'); ring(stand, 3.3, 3.45, top0 + 0.01, 0.008, 'bonedim'); }
  cable([[125.5, 17], [130.4, 17], [130.4, 12.4], [138, 12.4], [138, 11], [139.4, 11]]);

  furnish({ ring, block, tube, world, shift, rect, disk, G, U, FLOOR }, layout);

  // The stairs to the main cannon, which go up to the left, with a rail towards the hall, and stripes in front of them
  { const { at: [x, y, w, d], rail } = layout.stairs, n = 9, l = w / n, tones = ['bare', 'wall', 'wall', 'hull', 'hull', 'hull', 'deck3', 'deck3', 'deck']; put(x, y, w, d, top0, 0.02, 'well', 0);
    for (let i = 0; i < n; i++) { const z = 0.06 + ((n - 1 - i) / n) * 0.74; put(x + i * l, y + 0.06, l, d - 0.12, 0, z, tones[i], 0.012); put(x + (i + 1) * l - 0.14, y + 0.12, 0.12, d - 0.24, z, 0.012, 'bonedim', 0.002); }
    put(x - rail, y + d, w + rail, rail, 0, INNER, 'gun', 0.03); for (let i = 0; i < 5; i++) put(x + 0.2 + i * 1.3, y + d + 0.06, 0.9, rail - 0.12, INNER, 0.03, i % 2 ? 'bare' : 'red', 0.01); put(x + w - 0.45, y + d - 0.06, 0.45, rail + 0.12, 0, INNER + 0.1, 'bone', 0.03); put(x - rail, y, rail, d, 0, INNER, 'gun', 0.03);
    stripes(x + w + 0.12, y + 0.1, 0.5, d - 0.2, 5); }

  for (const [x, y] of [[21.5, 4], [21.5, 18], [16.2, 11]]) lamp(x, y, '#cfe6ff', 11);
  // The reactor lights its room
  for (const [x, y] of [[9.3, 11], [5.8, 7.6], [5.8, 14.4], [2.4, 8], [2.4, 14]]) lamp(x, y, '#ff7a45', 8, 0.8); lamp(8.6, 2.4, '#ffc79a', 7); lamp(8.6, 19.6, '#ffc79a', 7);
  for (let x = 30; x < 118; x += 11) lamp(x, 11, '#ffd2a0', 11);
  for (const { stand: [x, y] } of GUNS) { lamp(x - 5, y, '#ffc79a', 8); lamp(x + 6, y, '#ffc79a', 8); }
  lamp(90, 4, '#ffb27a', 8); lamp(80.5, 3, '#cfe6ff', 9); lamp(50.5, 18.4, '#ffd2a0', 7); lamp(87, 18, '#bfe9ff', 9); lamp(95, 18.5, '#bfe9ff', 6);
  for (const [x, y] of [[125, 5], [125, 16.5], [135, 11], [143, 6], [143, 16]]) lamp(x, y, '#cfe6ff', 11);
  }
}
/** An extinguisher that lies from a to b, its valve at b. `k` is the length of a unit. */
function extinguisher(a, b, k) {
  tube(a, b, [[0, 0.24 * k], [0.05, 0.32 * k], [0.66, 0.32 * k], [0.76, 0.2 * k], [0.78, 0.12 * k], [0.86, 0.12 * k], [0.87, 0.17 * k], [1, 0.15 * k]].map(([t, r]) => [t, r]), 'fire', 16, 'dark');
  const p = (t) => lerp(a, b, t); tube(p(0.3), p(0.44), [[0, 0.33 * k], [1, 0.33 * k]], 'bone', 16);
}

// ---------- a sliding door, instead of the ship: both halves, shut, around the middle of the deck. The game slides them apart
if (piece === 'door') {
  for (const list of [V, F, K]) list.length = 0;
  const at = (x, y, w, d, z, h, key, inset = 0.015, cut = 0) => block(world(...G([WIDE / 2 + x, DEEP / 2 + y]), z), rect(w * U, d * U, cut * U), h, key, inset);
  for (const s of [-1, 1]) {
    at(0, s * 1.76, 0.88, 3.48, 0, 0.6, 'hull', 0.03); // The leaf, and what lies on it
    for (const o of [-1, 1]) at(o * 0.37, s * 1.76, 0.1, 3.4, 0.58, 0.05, 'edge', 0.012);
    at(0, s * 2.62, 0.56, 1.5, 0.59, 0.045, 'red', 0.014, 0.1); at(0, s * 1.5, 0.5, 0.42, 0.59, 0.03, 'dark', 0.01, 0.06);
    for (const o of [-0.12, 0, 0.12]) at(0, s * 1.5 + o, 0.4, 0.05, 0.615, 0.012, 'pit', 0.002);
    for (const o of [0.5, 0.86]) { const [x, y] = G([WIDE / 2, DEEP / 2 + s * o]), k = -s; block(world(x, y, 0.59), [[-0.3, 0.02 * k], [0, 0.2 * k], [0.3, 0.02 * k], [0.3, -0.13 * k], [0, 0.05 * k], [-0.3, -0.13 * k]].map(([a, b]) => [a * U, b * U]), 0.03, 'bone', 0.006); }
    at(0, s * 0.12, 0.88, 0.2, 0.3, 0.36, 'gun', 0.02); at(0, s * 0.03, 0.8, 0.05, 0.3, 0.33, 'rubber', 0.004);
  }
}

// ---------- a crate with parts in it, instead of the ship: what the crew drags to the workshop
if (piece === 'crate') {
  for (const list of [V, F, K]) list.length = 0;
  const at = (x, y, w, d, z, h, key, inset = 0.015, cut = 0) => block(world(...G([WIDE / 2 + x, DEEP / 2 + y]), z), rect(w * U, d * U, cut * U), h, key, inset);
  at(0, 0, 1.5, 1.5, 0, 0.4, 'dark', 0.02, 0.12); at(0, 0, 1.2, 1.2, 0.4, 0.03, 'gun', 0.01, 0.06);
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) at(x * 0.58, y * 0.58, 0.42, 0.42, 0.36, 0.12, 'bone', 0.02, 0.1);
  for (const s of [-1, 1]) { at(s * 0.62, 0, 0.2, 0.62, 0.38, 0.06, 'red', 0.012); at(0, s * 0.62, 0.62, 0.2, 0.38, 0.06, 'red', 0.012); }
  at(0, 0, 0.74, 0.74, 0.42, 0.05, 'dark', 0.014, 0.16); for (const o of [-0.17, 0, 0.17]) at(0, o, 0.46, 0.07, 0.47, 0.012, 'glowline', 0);
}

// ---------- the room of the main cannon, instead of the ship: what one sees up there, with the upper end of the stairs. The hall below is not in it
if (piece === 'loft') {
  for (const list of [V, F, K]) list.length = 0;
  const { at: [sx, sy, sw, sd], loft: [x0, y0, x1, y1], cannon } = layout.stairs, [cx, cy] = G(cannon);
  const put = (x, y, w, d, z, h, key, inset = 0.02, cut = 0) => block(world(...G([x + w / 2, y + d / 2]), z), rect(w * U, d * U, cut * U), h, key, inset);
  const disc = (r, z, h, key, inset = 0.01, n = 48) => block(world(cx, cy, z), disk(r * U, n), h, key, inset);
  const spoke = (a, r, w, d, z, h, key, inset = 0.01) => block(world(cx + cos(a) * r * U, cy + sin(a) * r * U, z, a), rect(w * U, d * U), h, key, inset);
  put(x0 - 0.5, y0 - 0.5, x1 - x0 + 1, y1 - y0 + 1, -0.1, 0.1, 'pit', 0);
  for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) put(x0 + i * 1.8 + 0.03, y0 + k * 1.8 + 0.03, 1.74, 1.74, 0, 0.02, pick(['gun1', 'gun1', 'gun2']), 0.004);
  // The ring that the turret turns on, with its teeth, and the place to stand in the middle
  disc(4.2, 0.02, 0.02, 'dark'); disc(3.9, 0.04, 0.004, 'pit', 0); for (let i = 0; i < 48; i++) spoke((i / 48) * 2 * PI, 3.98, 0.2, 0.24, 0.04, 0.03, 'gun', 0.006); disc(3.62, 0.044, 0.02, 'gun1');
  for (let i = 0; i < 12; i++) spoke(((i + 0.5) / 12) * 2 * PI, 2.7, 1.5, 0.08, 0.064, 0.004, 'pit', 0);
  for (let i = 0; i < 8; i++) spoke((i / 8) * 2 * PI + PI / 8, 3.3, 0.24, 0.24, 0.064, 0.02, 'edge', 0.006);
  disc(1.5, 0.064, 0.012, 'dark'); disc(1.42, 0.076, 0.006, 'bonedim', 0); disc(1.28, 0.082, 0.004, 'dark', 0);
  // Shells as long as a mech along both walls
  for (const [y, from, count] of [[y1 - 0.75, x0 + 0.9, 9], [y0 + 0.75, x0 + 0.9, 9]]) { put(from - 0.35, y - 0.6, count * 0.82 + 0.1, 1.2, 0.02, 0.1, 'dark', 0.02); for (let i = 0; i < count; i++) { const [a, b] = G([from + i * 0.82, y]), s = y > cannon[1] ? 1 : -1; tube([a, b - s * 0.52 * U, 0.26], [a, b + s * 0.52 * U, 0.26], [[0, 0.28 * U], [0.55, 0.28 * U], [0.58, 0.24 * U], [0.8, 0.18 * U], [1, 0.03 * U]], i % 4 === 1 ? 'red' : 'bone', 14); } }
  put(x0 + 0.1, cannon[1] - 1.6, 0.6, 3.2, 0.02, 0.34, 'dark', 0.03); put(x0 + 0.24, cannon[1] - 1.3, 0.34, 2.6, 0.36, 0.01, 'screen', 0);
  // Steps that go down to the right, into the dark
  const n = 9, l = sw / n, tones = ['wall', 'hull', 'hull', 'hull', 'deck3', 'deck3', 'deck', 'deck', 'pit']; for (let i = 0; i < n; i++) { const z = -0.02 - ((i + 0.5) / n) * 0.75; put(sx + i * l, sy + 0.04, l, sd - 0.08, z - 0.1, 0.1, tones[i], 0.01); put(sx + (i + 1) * l - 0.14, sy + 0.12, 0.12, sd - 0.24, z, 0.012, 'bonedim', 0.002); }
  // Thick walls, as this is armor, with the way to the stairs left open
  const wall = (x, y, w, d) => { put(x, y, w, d, 0, INNER, 'wall', 0.03); const wide = w > d, long = wide ? w : d, m = max(1, round(long / 2)), q = long / m; for (let i = 0; i < m; i++) wide ? put(x + i * q + 0.08, y + 0.14, q - 0.16, d - 0.28, INNER, 0.03, i % 3 === 1 ? 'bare' : 'red', 0.012) : put(x + 0.14, y + i * q + 0.08, w - 0.28, q - 0.16, INNER, 0.03, i % 3 === 1 ? 'bare' : 'red', 0.012); };
  wall(x0 - 1.2, y0 - 1.2, x1 - x0 + 2.4, 1.2); wall(x0 - 1.2, y1, x1 - x0 + 2.4, 1.2); wall(x0 - 1.2, y0, 1.2, y1 - y0); wall(x1, sy + sd, 1.2, y1 - sy - sd); wall(x1, y0, 1.2, sy - y0);
  wall(x1 + 1.2, sy - 0.5, sw - 1.2, 0.5); wall(x1 + 1.2, sy + sd, sw - 1.2, 0.5);
  for (const [x, y] of [[x0 + 1.6, y0 + 2], [x1 - 1.6, y1 - 2]]) { const lamp = D.lights.new('lamp', 'POINT'); lamp.energy = 20; lamp.color = linear('#ffc79a'); lamp.shadow_soft_size = 0.3; const ob = D.objects.new('lamp', lamp); ob.location = [...G([x, y]), 0.95]; ob.visible_camera = false; scene.collection.objects.link(ob); }
}

const mesh = D.meshes.new('cinder');
mesh.from_pydata(V, [], F);
for (const m of slots) mesh.materials.append(m);
mesh.polygons.foreach_set('material_index', K); mesh.update();
scene.collection.objects.link(D.objects.new('cinder', mesh));

// ---------- light and pictures
scene.render.engine = engine; scene.view_settings.view_transform = 'AgX'; scene.view_settings.exposure = 0.35; scene.view_settings.look = 'AgX - Medium High Contrast';
const w = scene.world ?? (scene.world = D.worlds.new('air')); w.use_nodes = true;
const air = w.node_tree.nodes.get('Background'); air.inputs.get('Color').default_value = [0.55, 0.62, 0.8, 1]; air.inputs.get('Strength').default_value = 0.12;
const aimAt = (ob, p, t) => { const d = unit(sub(t, p)); ob.location = p; ob.rotation_euler = [Math.acos(-d[2]), 0, Math.atan2(d[0], -d[1]) + PI]; };
const sunny = (p, hex, energy, angle) => { const l = D.lights.new('sun', 'SUN'); l.energy = energy; l.angle = angle; l.color = linear(hex); const ob = D.objects.new('sun', l), d = unit(mul3(p, -1)); ob.rotation_euler = [Math.acos(-d[2]), 0, Math.atan2(d[0], -d[1]) + PI]; scene.collection.objects.link(ob); };
sunny([-6, 10, 13], '#fff0de', 2.6, 0.05); sunny([8, -8, 14], '#8fb4ff', 0.7, 0.2);
const eye = D.objects.new('eye', D.cameras.new('eye')); eye.data.clip_end = 900; scene.collection.objects.link(eye); scene.camera = eye;
if (save) await ba.session.save({ path: `${out}/${save}.blend` });
const made = {};
// A shot is either from above, `box` [x0, y0, x1, y1] in units at `scale` pixels each, or from an `eye` to a `target`
for (const s of shots) {
  scene.render.film_transparent = Boolean(s.box);
  let size = { width: s.width ?? width, height: s.height ?? height };
  if (s.box) { const [x0, y0, x1, y1] = s.box; eye.data.type = 'ORTHO'; eye.data.ortho_scale = max(x1 - x0, y1 - y0) * U; eye.location = [...G([(x0 + x1) / 2, (y0 + y1) / 2]), 80]; eye.rotation_euler = [0, 0, 0]; size = { width: round((x1 - x0) * s.scale), height: round((y1 - y0) * s.scale) }; air.inputs.get('Strength').default_value = 0.12; }
  else { eye.data.type = 'PERSP'; eye.data.lens = s.lens ?? 50; aimAt(eye, s.eye, s.target); air.inputs.get('Strength').default_value = 0.05; scene.render.film_transparent = true; }
  made[s.name] = (await ba.render.frame({ path: `${out}/${s.name}.png`, ...size, samples: s.samples ?? samples, engine, device: 'CPU', attach: 'none' })).elapsed_ms;
}
return { made, faces: F.length, nozzles: NOZZLES };
