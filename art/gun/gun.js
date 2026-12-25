// Our guns, seen from straight above, in the battlecruiser's materials. Without power it is dark, so it has no lamps. Written in units of the ship, as in live/space.blood; it points along x, around 0, 0.
// `params.make` says which. For the 'gatling', it renders the turret, 8 frames of the barrels, and 8 frames of how hot they are. The 'rail', the 'lightning' and the 'flame' gun, and the main 'cannon', which is larger, have one picture each, as they don't spin:
// what glows on them is drawn by the page. `params.grade` is 0, 1 for a gun that has changed after three steps on its path, and 2 at full power: more armor, more of what makes it what it is, and at the end bone instead of red. Those have a larger frame. pack.py makes the pictures of the game from those.
// Its mark is a split bow with a great gun lying between the two halves.
const { out, width = 1920, height = 1080, samples = 64, name = 'cruiser', engine = 'BLENDER_EEVEE', open = true, scale = 48, views = ['game', 'inside'], make = 'gatling', grade = 0 } = params;
await ba.session.reset({ width, height, fps: 24 });
for (const ob of Array.from(D.objects)) D.objects.remove(ob);
const scene = C.scene;
const { PI, cos, sin, max, min, hypot, floor, round, abs } = Math;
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
armor('deck', '#34373f', { rough: 0.62, metal: 0.2, seams: 0, vary: 0.1 }); armor('deck2', '#2b2d35', { rough: 0.62, metal: 0.2, seams: 0, vary: 0.1 }); armor('deck3', '#3f4148', { rough: 0.6, metal: 0.2, seams: 0, vary: 0.1 }); armor('wall', '#6a6e78', { rough: 0.45, metal: 0.4, seams: 0, vary: 0.05 });
armor('bonedim', '#8d867a', { chip: 0.6, under: '#34373f', seams: 0, rough: 0.6 }); armor('well', '#07080a', { seams: 0 }); armor('air', '#3f6f73', { seams: 0, rough: 0.4 }); armor('cable', '#8e2a24', { seams: 0, rough: 0.5 });
light('glowline', '#d8301f', 0.7); light('screen', '#7fc0ff', 2.2); light('screen2', '#ff6a50', 2.0);
light('window', '#ffd9a0', 5); light('white', '#e6f0ff', 5); light('drive', '#5fb0ff', 3.2); light('core', '#ff4a26', 4); light('signal', '#ff3b30', 8);
const edgeOf = { red: 'rededge', pit: 'pit', window: 'window', white: 'white', drive: 'drive', core: 'core', signal: 'signal', glowline: 'glowline', screen: 'screen', screen2: 'screen2', well: 'well', deck: 'deck3', deck2: 'deck', bonedim: 'bonedim' };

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
/** Does it on both sides, the same way. */
function both(fn) { const s = seed; fn(1); seed = s; fn(-1); }

// ---------- the gun
const U = 0.42, AXIS = 0.95, SIDES = 6, FRAMES = 8, HALF = make === 'cannon' ? [9.8, 4] : grade ? [5.6, 2.4] : [4.2, 1.9];
/** The paint of its armor, and of the stripes on that. */
const PAINT = grade === 2 ? 'bone' : 'red', STRIPE = grade === 2 ? 'red' : 'bone';
const suffix = grade ? `-${grade}` : '';
const S = (l) => l.map((v) => v * U), Q = (poly) => poly.map(S);
const slab = (z, poly, h, key, inset = 0.05) => block(world(0, 0, z * U), Q(poly), h * U, key, inset * U);
const bx = (x, y, w, d, z, h, key, inset = 0.03, k = 0) => block(world(x * U, y * U, z * U), Q(rect(w, d, k)), h * U, key, inset * U);
const disc = (x, y, r, z, h, key, inset = 0.03, n = 32) => block(world(x * U, y * U, z * U), disk(r * U, n), h * U, key, inset * U);
const pipe = (a, b, rs, key, n = 16, end = key) => tube(S(a), S(b), rs.map(([t, r]) => [t, r * U]), key, n, end);
const mirror = (poly) => poly.map(([x, y]) => [x, -y]).toReversed();
function finish(called) {
  const m = D.meshes.new(called); m.from_pydata(V, [], F); for (const q of slots) m.materials.append(q);
  m.polygons.foreach_set('material_index', K); m.update();
  const ob = D.objects.new(called, m); scene.collection.objects.link(ob); V.length = F.length = K.length = 0; return ob;
}

// The mount that it turns on
disc(0, 0, 1.5, 0, 0.16, 'dark', 0.06, 40); disc(0, 0, 1.36, 0.16, 0.05, 'gun', 0.03, 40);
for (let i = 0; i < 20; i++) { const a = ((i + 0.5) / 20) * 2 * PI; disc(1.42 * cos(a), 1.42 * sin(a), 0.045, 0.14, 0.05, 'edge', 0.01, 6); }
// The body, open at the front, where the barrels go in
slab(0.2, [[-1.62, -0.5], [-1.25, -0.92], [0.7, -0.98], [1.1, -0.7], [1.1, 0.7], [0.7, 0.98], [-1.25, 0.92], [-1.62, 0.5]], 0.5, 'hull', 0.12);
// Red armor on both cheeks, in two plates
for (const s of [1, -1]) {
  const side = (p) => (s > 0 ? p : mirror(p));
  slab(0.3, side([[-0.62, 0.74], [0.95, 0.74], [1.5, 0.84], [1.42, 1.14], [0.95, 1.4], [-0.5, 1.4], [-0.72, 1.2]]), 0.72, PAINT, 0.09);
  slab(0.3, side([[-1.38, 0.62], [-0.78, 0.72], [-0.86, 1.18], [-1.12, 1.12], [-1.45, 0.86]]), 0.56, PAINT, 0.07);
  slab(1.02, side([[-0.3, 0.9], [0.42, 0.9], [0.42, 1.24], [-0.2, 1.24], [-0.3, 1.14]]), 0.06, 'dark', 0.025);
  for (let i = 0; i < 5; i++) slab(1.08, side([[-0.2 + i * 0.12, 0.96], [-0.15 + i * 0.12, 0.96], [-0.1 + i * 0.12, 1.18], [-0.15 + i * 0.12, 1.18]]), 0.012, 'pit', 0);
  slab(1.02, side([[0.62, 0.86], [0.76, 0.86], [0.92, 1.26], [0.78, 1.26]]), 0.03, STRIPE, 0.012); slab(1.02, side([[0.88, 0.88], [1.02, 0.9], [1.14, 1.16], [1.02, 1.22]]), 0.03, STRIPE, 0.012);
  for (const x of [-1.2, -1.04]) bx(x, s * 0.9, 0.08, 0.1, 0.86, 0.02, 'bare', 0.01);
  if (grade) {
    // A second layer outside of that, with bolts, and thicker shoulders at full power
    slab(0.24, side([[-0.9, 1.3], [1.1, 1.3], [1.75, 1.42], [1.5, 1.78], [-0.6, 1.86], [-1.05, 1.62]]), 0.6, 'dark', 0.08); slab(0.5, side([[-0.62, 1.46], [0.72, 1.46], [1.02, 1.72], [-0.5, 1.8]]), 0.46, PAINT, 0.07);
    for (let i = 0; i < 4; i++) disc(-0.36 + i * 0.36, s * 1.63, 0.055, 0.96, 0.04, 'edge', 0.01, 6);
    slab(0.3, side([[1.42, 0.86], [2.05, 0.8], [2.2, 0.94], [1.75, 1.36], [1.4, 1.2]]), 0.62, PAINT, 0.07);
  }
  if (grade === 2) { slab(0.3, side([[-1.95, 0.5], [-1.45, 0.66], [-1.3, 1.5], [-1.75, 1.72], [-2.15, 1.2]]), 0.7, PAINT, 0.09); slab(1.0, side([[-1.9, 0.86], [-1.56, 0.92], [-1.52, 1.06], [-1.88, 1.0]]), 0.03, STRIPE, 0.01); slab(0.98, side([[-0.1, 1.5], [0.06, 1.5], [0.22, 1.74], [0.06, 1.76]]), 0.03, STRIPE, 0.01); }
}
// What all of that is bolted to
if (grade && make !== 'cannon') slab(0.12, [[-2.3, -0.9], [-1.95, -1.5], [-0.8, -1.72], [1.3, -1.6], [1.3, 1.6], [-0.8, 1.72], [-1.95, 1.5], [-2.3, 0.9]], 0.26, 'dark', 0.1);
let base, spin = null;
if (make === 'cannon') {
  // The main cannon on top of the ship: its own turret, much larger, with three barrels. The same one as in cinder.js, but near enough to see its plates
  V.length = F.length = K.length = 0;
  disc(0, 0, 3.75, 0, 0.3, 'dark', 0.1, 48); disc(0, 0, 3.5, 0.3, 0.08, 'gun', 0.04, 48);
  for (let i = 0; i < 32; i++) { const a = ((i + 0.5) / 32) * 2 * PI; disc(3.62 * cos(a), 3.62 * sin(a), 0.07, 0.28, 0.08, 'edge', 0.015, 6); }
  slab(0.36, [[-3.6, -1.9], [-1.9, -3.05], [1.7, -2.85], [3.3, -1.8], [3.3, 1.8], [1.7, 2.85], [-1.9, 3.05], [-3.6, 1.9]], 1.3, 'hull', 0.35);
  slab(1.62, [[-3.05, -1.5], [-1.7, -2.4], [1.4, -2.25], [2.6, -1.45], [2.6, 1.45], [1.4, 2.25], [-1.7, 2.4], [-3.05, 1.5]], 0.3, 'dark', 0.12);
  for (const s of [1, -1]) {
    const side = (p) => (s > 0 ? p : mirror(p));
    slab(1.5, side([[-1.7, 1.5], [1.2, 1.5], [2.3, 1.62], [1.5, 2.5], [-1.6, 2.72], [-2.2, 2.3]]), 0.6, PAINT, 0.12);
    slab(1.5, side([[-3.3, 0.9], [-2.0, 1.4], [-2.4, 2.2], [-3.3, 1.7]]), 0.5, PAINT, 0.1);
    slab(2.1, side([[-1.2, 1.75], [0.3, 1.75], [0.3, 2.3], [-1.0, 2.36]]), 0.08, 'dark', 0.03); for (let i = 0; i < 8; i++) bx(-0.9 + i * 0.15, s * 2.03, 0.06, 0.4, 2.18, 0.015, 'pit', 0);
    for (const x of [0.7, 1.1]) slab(2.1, side([[x, 1.7], [x + 0.22, 1.7], [x + 0.5, 2.36], [x + 0.28, 2.38]]), 0.04, STRIPE, 0.015);
    for (const x of [-2.9, -2.6, -2.3]) bx(x, s * 1.25 + s * (x + 2.9) * 0.55, 0.12, 0.16, 2.0, 0.05, 'bare', 0.02);
    // Two eyes far apart, to tell how far away something is
    pipe([-0.6, s * 2.9, 1.3], [-0.6, s * 3.5, 1.3], [[0, 0.3], [0.7, 0.3], [0.8, 0.36], [1, 0.34]], 'gun', 16, 'pit');
  }
  // Red armor over the breeches, a hatch and the vents behind it
  bx(-0.5, 0, 2.6, 2.3, 1.9, 0.34, PAINT, 0.12, 0.35); disc(-0.9, 0, 0.72, 2.24, 0.12, 'dark', 0.05, 24); disc(-0.9, 0, 0.5, 2.36, 0.05, 'gun', 0.03, 24); bx(-0.9, 0, 0.7, 0.1, 2.41, 0.05, 'edge', 0.01);
  for (const y of [-0.7, 0, 0.7]) bx(0.45, y, 0.5, 0.34, 2.24, 0.06, 'dark', 0.02, 0.05);
  for (let i = 0; i < 6; i++) bx(-2.95 + i * 0.2, 0, 0.09, 1.7, 1.92, 0.06, i % 2 ? 'pit' : 'gun', 0.01);
  for (const y of [-1.15, 0, 1.15]) {
    bx(2.75, y, 1.3, 0.98, 0.9, 1.0, 'dark', 0.12, 0.12);
    pipe([2.6, y, 1.4], [9, y, 1.4], [[0, 0.5], [0.13, 0.5], [0.14, 0.42], [0.4, 0.4], [0.41, 0.31], [0.86, 0.27], [0.87, 0.4], [0.98, 0.42], [1, 0.38]], 'bare', 24, 'pit');
    pipe([3.55, y, 1.4], [3.85, y, 1.4], [[0, 0.5], [0.15, 0.56], [0.85, 0.56], [1, 0.5]], PAINT, 24); pipe([5.1, y, 1.4], [5.35, y, 1.4], [[0, 0.42], [0.2, 0.47], [0.8, 0.47], [1, 0.42]], 'dark', 24);
    for (const x of [8.35, 8.58, 8.8]) for (const s of [1, -1]) bx(x, y + s * 0.34, 0.1, 0.16, 1.55, 0.14, 'pit', 0.01);
  }
  if (grade) for (const s of [1, -1]) {
    const side = (p) => (s > 0 ? p : mirror(p));
    slab(1.3, side([[-1.5, 2.62], [1.3, 2.5], [2.1, 2.7], [1.2, 3.4], [-1.2, 3.55], [-1.9, 3.1]]), 0.66, 'dark', 0.12); slab(1.7, side([[-1.1, 2.82], [0.9, 2.74], [1.3, 2.86], [0.9, 3.2], [-0.95, 3.34]]), 0.5, PAINT, 0.1);
    for (let i = 0; i < 5; i++) disc(-0.8 + i * 0.38, s * 3.02, 0.08, 2.2, 0.05, 'edge', 0.01, 6);
    // Heavier barrels, with a collar in front
    pipe([6.2, s * 1.15, 1.4], [6.7, s * 1.15, 1.4], [[0, 0.36], [0.15, 0.5], [0.85, 0.5], [1, 0.36]], PAINT, 24); pipe([7.9, s * 1.15, 1.4], [9.25, s * 1.15, 1.4], [[0, 0.34], [0.12, 0.52], [0.9, 0.54], [1, 0.46]], 'dark', 24, 'pit');
    for (let i = 0; i < 4; i++) bx(8.2 + i * 0.24, s * 1.15, 0.09, 0.8, 1.86, 0.09, 'pit', 0.01);
  }
  if (grade === 2) {
    // The one in the middle is something else: a wide throat with rings around it, that the last shell of each load comes out of
    pipe([2.7, 0, 1.6], [8.6, 0, 1.6], [[0, 0.8], [0.1, 0.92], [0.8, 0.74], [0.82, 0.92], [0.97, 1], [1, 0.9]], 'dark', 32, 'well');
    for (let i = 0; i < 6; i++) pipe([3.5 + i * 0.75, 0, 1.6], [3.82 + i * 0.75, 0, 1.6], [[0, 0.9], [0.2, 1.04 - i * 0.02], [0.8, 1.04 - i * 0.02], [1, 0.9]], i % 2 ? 'bare' : PAINT, 32);
    disc(-0.9, 0, 0.95, 2.3, 0.2, 'gun', 0.06, 32); disc(-0.9, 0, 0.72, 2.5, 0.06, 'well', 0.02, 32);
  }
  base = finish('gun-cannon');
} else if (make === 'gatling') {
if (grade === 2) {
  // Two of everything, side by side: the page draws the barrels twice, three quarters as large
  for (const s of [1, -1]) {
    pipe([-0.5, s * 0.52, AXIS], [1.0, s * 0.52, AXIS], [[0, 0.36], [0.06, 0.42], [0.94, 0.42], [1, 0.38]], 'dark', 20);
    for (let i = 0; i < 6; i++) pipe([-0.34 + i * 0.17, s * 0.52, AXIS], [-0.26 + i * 0.17, s * 0.52, AXIS], [[0, 0.44], [0.15, 0.48], [0.85, 0.48], [1, 0.44]], 'gun', 20);
    pipe([0.6, s * 0.52, AXIS], [1.14, s * 0.52, AXIS], [[0, 0.46], [0.12, 0.53], [0.8, 0.53], [1, 0.47]], 'bare', 16, 'pit'); pipe([0.78, s * 0.52, AXIS], [0.9, s * 0.52, AXIS], [[0, 0.54], [0.1, 0.56], [0.9, 0.56], [1, 0.54]], 'red', 16);
    disc(-1.05, s * 0.52, 0.5, 0.62, 0.5, 'dark', 0.06, 24); disc(-1.05, s * 0.52, 0.42, 1.12, 0.07, 'red', 0.04, 8); disc(-1.05, s * 0.52, 0.16, 1.19, 0.05, 'bare', 0.03, 8);
  }
  bx(0.2, 0, 1.3, 0.2, 1.4, 0.16, 'bone', 0.04, 0.04);
} else {
// The breech: a motor, with ribs to cool it, and a collar that holds the barrels
pipe([-0.5, 0, AXIS], [1.0, 0, AXIS], [[0, 0.46], [0.06, 0.54], [0.94, 0.54], [1, 0.5]], 'dark', 20);
for (let i = 0; i < 6; i++) pipe([-0.34 + i * 0.17, 0, AXIS], [-0.26 + i * 0.17, 0, AXIS], [[0, 0.57], [0.15, 0.61], [0.85, 0.61], [1, 0.57]], 'gun', 20);
pipe([0.82, 0, AXIS], [1.36, 0, AXIS], [[0, 0.62], [0.12, 0.72], [0.8, 0.72], [1, 0.64]], 'bare', 16, 'pit');
pipe([1.0, 0, AXIS], [1.12, 0, AXIS], [[0, 0.73], [0.1, 0.755], [0.9, 0.755], [1, 0.73]], 'red', 16);
bx(0.32, 0, 1.0, 0.2, 1.5, 0.12, 'hull', 0.03, 0.04); for (const x of [0.02, 0.32, 0.62]) bx(x, 0, 0.12, 0.09, 1.62, 0.02, 'pit', 0.005);
// The drum with shells, and the belt from it to the breech
disc(-1.02, 0, 0.6, 0.62, 0.5, 'dark', 0.06, 24); disc(-1.02, 0, 0.5, 1.12, 0.07, 'red', 0.04, 8); disc(-1.02, 0, 0.2, 1.19, 0.05, 'bare', 0.03, 8);
for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; disc(-1.02 + 0.36 * cos(a), 0.36 * sin(a), 0.045, 1.185, 0.02, 'pit', 0.005, 8); }
for (let i = 0; i < 9; i++) { const t = i / 8, x = -0.86 + t * 0.92, y = 0.56 + 0.13 * sin(t * PI), a = 0.13 * PI * cos(t * PI) / 0.92, z = 1.08 + 0.12 * t, d = [-sin(a) * 0.12, cos(a) * 0.12]; pipe([x - d[0], y - d[1], z], [x + d[0], y + d[1], z], [[0, 0.045], [0.68, 0.045], [0.75, 0.03], [1, 0.012]], i % 4 === 3 ? 'red' : 'bone', 8); }
// Two more drums at its sides, and what cools it
if (grade) for (const s of [1, -1]) { disc(-1.75, s * 0.52, 0.42, 0.4, 0.6, 'dark', 0.06, 24); disc(-1.75, s * 0.52, 0.33, 1.0, 0.06, 'red', 0.03, 8); disc(-1.75, s * 0.52, 0.13, 1.06, 0.04, 'bare', 0.02, 8); for (let i = 0; i < 5; i++) bx(1.5 + i * 0.13, s * 0.76, 0.06, 0.2, 0.7, 0.3, i % 2 ? 'gun' : 'edge', 0.01); }
}
base = finish('gun-base');

// What spins: six barrels on a shaft, and three clamps. Built around x, so that it can turn
const barrels = (key, dark) => {
  pipe([0.9, 0, 0], [3.5, 0, 0], [[0, 0.16], [1, 0.16]], dark, 12);
  for (let i = 0; i < SIDES; i++) { const a = (i / SIDES) * 2 * PI, y = 0.4 * cos(a), z = 0.4 * sin(a); pipe([0.9, y, z], [4, y, z], [[0, 0.16], [0.27, 0.16], [0.28, 0.125], [0.9, 0.12], [0.905, 0.16], [0.985, 0.16], [1, 0.145]], key, 14, dark); }
};
/** A round plate with a hollow between each two barrels, and a bolt over each. */
const clamp = (x0, x1, r, key) => {
  const n = SIDES * 6, P = (q) => [...Array(n).keys()].map((i) => { const a = (i / n) * 2 * PI, k = q * (0.94 + 0.06 * cos(a * SIDES)); return [k * cos(a) * U, k * sin(a) * U]; });
  loft([[x0 * U, P(r - 0.04)], [(x0 + 0.04) * U, P(r)], [(x1 - 0.04) * U, P(r)], [x1 * U, P(r - 0.04)]], key, { cap: 'dark' });
  for (let i = 0; i < SIDES; i++) { const a = (i / SIDES) * 2 * PI, m = (x0 + x1) / 2; pipe([m, (r - 0.05) * cos(a), (r - 0.05) * sin(a)], [m, (r + 0.045) * cos(a), (r + 0.045) * sin(a)], [[0, 0.06], [0.8, 0.06], [1, 0.045]], 'edge', 8); }
};
barrels('bare', 'pit'); clamp(1.6, 1.84, 0.62, 'dark'); clamp(2.5, 2.72, 0.61, 'red'); clamp(3.34, 3.56, 0.6, 'dark');
spin = finish('gun-barrels'); spin.location = [0, 0, AXIS * U];
} else {
  if (make === 'rail') {
    // Two long rails with a gap between them, held apart by clamps. The page lights the gap while it charges
    for (const s of [1, -1]) {
      const side = (p) => (s > 0 ? p : mirror(p));
      slab(0.62, side([[-0.7, 0.16], [3.9, 0.16], [4.05, 0.24], [4.05, 0.44], [3.8, 0.58], [-0.7, 0.58]]), 0.62, 'bare', 0.07);
      slab(1.22, side([[0.2, 0.26], [3.5, 0.26], [3.62, 0.34], [3.5, 0.46], [0.2, 0.46]]), 0.05, 'dark', 0.02);
      for (let i = 0; i < 9; i++) bx(1.55 + i * 0.22, s * 0.36, 0.07, 0.14, 1.26, 0.03, 'edge', 0.008);
      slab(0.62, side([[3.72, 0.14], [4.08, 0.2], [4.08, 0.5], [3.86, 0.64], [3.72, 0.64]]), 0.68, 'red', 0.05);
    }
    bx(1.7, 0, 4.2, 0.3, 0.5, 0.12, 'well', 0.01);
    if (grade) {
      // Longer rails, and more of what stores the charge
      bx(4.3, 0, 1.4, 0.3, 0.5, 0.12, 'well', 0.01);
      for (const s of [1, -1]) {
        const side = (p) => (s > 0 ? p : mirror(p)), end = grade === 2 ? 5.45 : 4.85;
        slab(0.6, side([[3.6, 0.15], [end, 0.17], [end + 0.05, 0.3], [end - 0.2, 0.56], [3.6, 0.66]]), 0.72, 'bare', 0.07); slab(1.3, side([[3.7, 0.28], [end - 0.35, 0.28], [end - 0.45, 0.44], [3.7, 0.5]]), 0.06, 'dark', 0.02);
        slab(0.6, side([[end - 0.45, 0.14], [end, 0.17], [end, 0.5], [end - 0.4, 0.74]]), 0.82, PAINT, 0.05);
        for (const x of [-1.95, -1.4]) { disc(x, s * 0.95, 0.27, 0.4, 0.75, 'dark', 0.05, 20); disc(x, s * 0.95, 0.19, 1.15, 0.05, 'gun', 0.02, 20); disc(x, s * 0.95, 0.08, 1.2, 0.05, 'bone', 0.02, 8); }
        if (grade === 2) for (let i = 0; i < 5; i++) slab(0.7, side([[1.7 + i * 0.62, 0.6], [2.0 + i * 0.62, 0.6], [1.86 + i * 0.62, 1.02 - i * 0.08], [1.66 + i * 0.62, 1.02 - i * 0.08]]), 0.4, 'bone', 0.05);
      }
    }
    for (const [x, key] of [[1.4, 'red'], [2.3, 'dark'], [3.2, 'dark']]) { for (const s of [1, -1]) { bx(x, s * 0.52, 0.34, 0.36, 0.56, 0.86, key, 0.07, 0.06); disc(x, s * 0.56, 0.07, 1.42, 0.04, 'edge', 0.01, 6); } bx(x, 0, 0.16, 0.8, 1.3, 0.1, 'gun', 0.03); }
    // What stores the charge: four fat cells at the back, tied together
    for (const [x, y] of [[-1.16, 0.34], [-1.16, -0.34], [-0.42, 0.34], [-0.42, -0.34]]) { disc(x, y, 0.34, 0.66, 0.6, 'dark', 0.05, 20); disc(x, y, 0.25, 1.26, 0.05, 'gun', 0.02, 20); disc(x, y, 0.1, 1.31, 0.05, 'bone', 0.02, 8); }
    bx(-0.79, 0, 1.1, 0.12, 1.3, 0.07, 'cable', 0.02); bx(0.3, 0, 0.3, 1.1, 0.7, 0.72, 'hull', 0.06, 0.08); bx(0.3, 0, 0.12, 0.8, 1.42, 0.03, 'bone', 0.01);
  } else if (make === 'lightning') {
    // A large coil at the back, bowls of bone that keep the charge in, and a fork that lets it go
    pipe([-1.35, 0, AXIS], [0.75, 0, AXIS], [[0, 0.5], [0.05, 0.6], [0.95, 0.6], [1, 0.5]], 'dark', 24);
    for (let i = 0; i < 11; i++) pipe([-1.2 + i * 0.165, 0, AXIS], [-1.08 + i * 0.165, 0, AXIS], [[0, 0.6], [0.25, 0.68], [0.75, 0.68], [1, 0.6]], i % 5 === 4 ? 'bare' : 'cable', 24);
    bx(-0.4, 0, 1.7, 0.16, 1.6, 0.1, 'hull', 0.03, 0.03);
    pipe([0.7, 0, AXIS], [3.1, 0, AXIS], [[0, 0.24], [1, 0.16]], 'gun', 16);
    for (let i = 0; i < 6; i++) { const x = 0.95 + i * 0.36, q = 0.62 - i * 0.055; pipe([x, 0, AXIS], [x + 0.24, 0, AXIS], [[0, q * 0.55], [0.35, q], [0.6, q], [1, q * 0.45]], i === 2 ? 'red' : 'bone', 24); }
    pipe([3.05, 0, AXIS], [3.3, 0, AXIS], [[0, 0.2], [0.3, 0.3], [0.8, 0.3], [1, 0.2]], 'bare', 16);
    for (const s of [1, -1]) { pipe([3.18, s * 0.16, AXIS], [3.42, s * 0.52, AXIS], [[0, 0.1], [1, 0.09]], 'bare', 10); pipe([3.4, s * 0.52, AXIS], [4.02, s * 0.36, AXIS], [[0, 0.1], [0.8, 0.07], [1, 0.02]], 'edge', 10); }
    pipe([3.25, 0, AXIS], [3.72, 0, AXIS], [[0, 0.09], [0.8, 0.07], [1, 0.02]], 'edge', 10);
    if (grade) for (const s of [1, -1]) {
      // A smaller coil at each side with an arm of its own, and at full power two more
      pipe([-0.6, s * 1.2, AXIS + 0.1], [1.2, s * 1.2, AXIS + 0.1], [[0, 0.2], [0.05, 0.26], [0.95, 0.26], [1, 0.2]], 'dark', 20);
      for (let i = 0; i < 10; i++) pipe([-0.5 + i * 0.165, s * 1.2, AXIS + 0.1], [-0.4 + i * 0.165, s * 1.2, AXIS + 0.1], [[0, 0.26], [0.25, 0.32], [0.75, 0.32], [1, 0.26]], i % 5 === 4 ? 'bare' : 'cable', 20);
      pipe([1.2, s * 1.2, AXIS], [2.9, s * 0.98, AXIS], [[0, 0.12], [1, 0.08]], 'gun', 12);
      for (let i = 0; i < 4; i++) { const x = 1.4 + i * 0.36, y = s * (1.17 - i * 0.045), q = 0.32 - i * 0.03; pipe([x, y, AXIS], [x + 0.2, y, AXIS], [[0, q * 0.5], [0.35, q], [0.6, q], [1, q * 0.4]], 'bone', 20); }
      pipe([2.86, s * 0.98, AXIS], [3.9, s * 0.8, AXIS], [[0, 0.11], [0.8, 0.07], [1, 0.02]], 'edge', 10);
      if (grade === 2) { pipe([3.3, s * 0.3, AXIS], [3.7, s * 0.66, AXIS], [[0, 0.1], [1, 0.09]], 'bare', 10); pipe([3.68, s * 0.66, AXIS], [4.9, s * 0.4, AXIS], [[0, 0.11], [0.8, 0.07], [1, 0.02]], 'edge', 10); }
    }
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) disc(-1.05 + i * 0.4, s * 0.68, 0.06, 0.7, 0.3, 'edge', 0.02, 8);
  } else {
    // Two tanks, a thick pipe under a shield with holes, and a wide mouth that is black with soot
    for (const s of [1, -1]) {
      pipe([-1.62, s * 0.38, AXIS], [0.28, s * 0.38, AXIS], [[0, 0.1], [0.04, 0.24], [0.12, 0.35], [0.88, 0.35], [0.96, 0.24], [1, 0.1]], 'red', 24);
      for (const x of [-1.2, -0.24]) pipe([x, s * 0.38, AXIS], [x + 0.12, s * 0.38, AXIS], [[0, 0.36], [0.1, 0.375], [0.9, 0.375], [1, 0.36]], x < -1 ? 'bone' : 'dark', 24);
      pipe([0.24, s * 0.38, AXIS], [0.86, s * 0.2, AXIS], [[0, 0.1], [1, 0.1]], 'cable', 12);
      pipe([0.8, s * 0.52, AXIS - 0.1], [3.3, s * 0.36, AXIS - 0.1], [[0, 0.06], [1, 0.05]], 'edge', 8);
    }
    pipe([0.7, 0, AXIS], [1.15, 0, AXIS], [[0, 0.4], [0.15, 0.56], [0.85, 0.56], [1, 0.4]], 'bare', 20);
    pipe([1.1, 0, AXIS], [3.1, 0, AXIS], [[0, 0.36], [1, 0.36]], 'dark', 24);
    for (let i = 0; i < 6; i++) for (const y of [0.17, -0.17, 0]) disc(1.36 + i * 0.3 + (y ? 0 : 0.15), y, 0.07, 1.27 + (y ? 0 : 0.04), 0.02, 'well', 0.002, 12);
    pipe([2.98, 0, AXIS], [3.16, 0, AXIS], [[0, 0.42], [0.2, 0.47], [0.8, 0.47], [1, 0.42]], 'red', 24);
    pipe([3.14, 0, AXIS], [4.02, 0, AXIS], [[0, 0.36], [0.3, 0.42], [0.92, 0.66], [1, 0.64]], 'gun', 28, 'well');
    pipe([3.78, 0, AXIS], [3.88, 0, AXIS], [[0, 0.61], [0.2, 0.65], [0.8, 0.67], [1, 0.65]], 'pit', 28);
    for (const s of [1, -1]) bx(3.5, s * 0.55, 0.7, 0.1, 0.8, 0.16, 'bare', 0.03);
    if (grade) for (const s of [1, -1]) {
      // Two more tanks, and a smaller mouth at each side
      pipe([-1.9, s * 1.12, AXIS - 0.1], [0.1, s * 1.12, AXIS - 0.1], [[0, 0.08], [0.04, 0.2], [0.12, 0.3], [0.88, 0.3], [0.96, 0.2], [1, 0.08]], grade === 2 ? 'bone' : 'red', 24);
      for (const x of [-1.5, -0.4]) pipe([x, s * 1.12, AXIS - 0.1], [x + 0.12, s * 1.12, AXIS - 0.1], [[0, 0.31], [0.1, 0.33], [0.9, 0.33], [1, 0.31]], 'dark', 24);
      pipe([0.1, s * 1.12, AXIS], [1.9, s * 0.98, AXIS], [[0, 0.1], [1, 0.12]], 'cable', 12); pipe([1.8, s * 0.98, AXIS], [3.0, s * 0.94, AXIS], [[0, 0.2], [0.6, 0.2], [0.7, 0.24], [1, 0.36]], 'gun', 24, 'well');
      if (grade === 2) { pipe([2.72, s * 0.95, AXIS], [2.84, s * 0.95, AXIS], [[0, 0.3], [0.2, 0.35], [0.8, 0.37], [1, 0.33]], 'red', 24); }
    }
    if (grade === 2) pipe([3.9, 0, AXIS], [4.7, 0, AXIS], [[0, 0.62], [0.5, 0.72], [0.92, 0.92], [1, 0.88]], 'bare', 32, 'well');
  }
  base = finish(`gun-${make}`);
}

// ---------- the light
scene.render.engine = engine; scene.view_settings.view_transform = 'AgX'; scene.view_settings.exposure = make === 'cannon' ? 0.75 : 0.35; scene.view_settings.look = 'AgX - Medium High Contrast';
const w = scene.world ?? (scene.world = D.worlds.new('air')); w.use_nodes = true;
const air = w.node_tree.nodes.get('Background'); air.inputs.get('Color').default_value = [0.55, 0.62, 0.8, 1]; air.inputs.get('Strength').default_value = 0.12;
const sunny = (p, hex, energy, angle) => { const l = D.lights.new('sun', 'SUN'); l.energy = energy; l.angle = angle; l.color = linear(hex); const ob = D.objects.new('sun', l), d = unit(mul3(p, -1)); ob.rotation_euler = [Math.acos(-d[2]), 0, Math.atan2(d[0], -d[1]) + PI]; scene.collection.objects.link(ob); };
// It turns in the game, so its light comes from all around: from one side, its shadows would turn with it. None from straight above, which makes flat paint pale
for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; sunny([cos(a), sin(a), 1.1], '#fff3e6', 0.42, 0.35); }
const eye = D.objects.new('eye', D.cameras.new('eye')); eye.data.type = 'ORTHO'; eye.data.ortho_scale = HALF[0] * 2 * U; eye.location = [0, 0, 40]; eye.rotation_euler = [0, 0, 0]; scene.collection.objects.link(eye); scene.camera = eye;
scene.render.film_transparent = true;
if ((params.part ?? "all") !== "barrels" && params.part !== "hot") await ba.session.save({ path: `${out}/gun.blend` });
const size = { width: round(HALF[0] * 2 * scale), height: round(HALF[1] * 2 * scale) };
const shoot = (file) => ba.render.frame({ path: `${out}/${file}.png`, ...size, samples, engine, device: 'CPU', attach: 'none' });
if (make !== 'gatling') { await shoot(make + suffix); return { faces: base.data.polygons.length }; }
// The barrels of the Gatling stay the same
if (grade) { spin.visible_camera = false; await shoot('base' + suffix); return { faces: base.data.polygons.length }; }
const part = params.part ?? 'all', turn = (i) => { spin.rotation_euler = [(i / FRAMES) * (2 * PI / SIDES), 0, 0]; };
const frames = params.frames ?? [...Array(FRAMES).keys()];
if (part === 'all' || part === 'base') { spin.visible_camera = false; await shoot('base'); spin.visible_camera = true; }
base.is_holdout = true;
if (part === 'all' || part === 'barrels') for (const i of frames) { turn(i); await shoot(`barrels-${i}`); }
if (part === 'all' || part === 'hot') {
  // Heat as a gray value: more towards the muzzle, less at the rims and on the clamps. pack.py gives it its color
  const heat = (called, most) => { const m = D.materials.new(called); m.use_nodes = true; const { nodes, links } = m.node_tree; nodes.clear();
    const geo = nodes.new('ShaderNodeNewGeometry'), p = nodes.new('ShaderNodeSeparateXYZ'), n = nodes.new('ShaderNodeSeparateXYZ'), r = nodes.new('ShaderNodeMapRange'), a = nodes.new('ShaderNodeMath'), b = nodes.new('ShaderNodeMath'), c = nodes.new('ShaderNodeMath'), e = nodes.new('ShaderNodeEmission'), o = nodes.new('ShaderNodeOutputMaterial');
    links.new(geo.outputs.get('Position'), p.inputs[0]); links.new(geo.outputs.get('Normal'), n.inputs[0]); links.new(p.outputs[0], r.inputs[0]);
    [1.3 * U, 3.95 * U, 0, most].forEach((v, i) => { r.inputs[i + 1].default_value = v; });
    a.operation = 'MULTIPLY'; links.new(n.outputs[2], a.inputs[0]); a.inputs[1].default_value = 0.4; b.operation = 'ADD'; links.new(a.outputs[0], b.inputs[0]); b.inputs[1].default_value = 0.6;
    c.operation = 'MULTIPLY'; links.new(r.outputs[0], c.inputs[0]); links.new(b.outputs[0], c.inputs[1]); links.new(c.outputs[0], e.inputs.get('Color')); links.new(e.outputs[0], o.inputs[0]); return m; };
  const hot = heat('hot', 1), warm = heat('warm', 0.5), cool = heat('cool', 0.12);
  slots.forEach((_, i) => { spin.data.materials[i] = i === slot.bare ? hot : i === slot.pit ? cool : warm; });
  scene.view_settings.view_transform = 'Raw'; scene.view_settings.look = 'None'; scene.view_settings.exposure = 0;
  for (const i of frames) { turn(i); await shoot(`hot-${i}`); }
}
return { faces: base.data.polygons.length + spin.data.polygons.length };
