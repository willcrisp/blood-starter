// The battlecruiser with its roof off, so that a crew can walk around in it, and the same one with the roof on. `open` says which.
// A battlecruiser of our own: long and slim, layered armor plates, worn paint, turrets along the back, a tower aft. The bow points along x.
// Its mark is a split bow with a great gun lying between the two halves.
const { out, width = 1920, height = 1080, samples = 64, name = 'cruiser', engine = 'BLENDER_EEVEE', open = true, scale = 48, views = ['game', 'inside'] } = params;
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

// ---------- hulls
// Corners from the top, clockwise when seen from ahead: a flat top, a slope, an upright side, a slope below, and a flat keel
const prof = (w, zt, zs, zl, zb, top = 0.5, keel = 0.45) => [[-w * top, zt], [w * top, zt], [w, zs], [w, zl], [w * keel, zb], [-w * keel, zb], [-w, zl], [-w, zs]];
const main = loft([
  [-14.5, prof(2.1, 1.25, 0.55, -0.5, -1.35)], [-12, prof(2.75, 1.45, 0.65, -0.6, -1.7)], [-7, prof(3.0, 1.5, 0.6, -0.65, -1.95)], [-1, prof(2.8, 1.35, 0.55, -0.6, -1.85)],
  [4, prof(2.35, 1.1, 0.45, -0.5, -1.5)], [6.5, prof(1.95, 0.8, 0.35, -0.4, -1.1)],
], ['hull', 'hull', 'hull', 'dark', 'dark', 'dark', 'hull', 'hull']);
const tones = ['hull', 'hull', 'hull', 'dark', 'bare'];
both((s) => {
  const [slope, side, low] = s > 0 ? [1, 2, 3] : [7, 6, 5];
  plate(main, slope, -14, 6.3, 3, (x, r) => (r === 0 && x > -6 && x < 5 ? 'red' : pick(tones)), { thick: [0.04, 0.13] });
  plate(main, side, -14, 6.3, 3, tones, { lights: 0.4, thick: [0.04, 0.14] });
  plate(main, low, -14, 6, 4, ['dark', 'dark', 'bare', 'hull'], { thick: [0.03, 0.12], skip: 0.25 });
});
plate(main, 0, -14, 6.2, 5, tones, { skip: 0.3 }); plate(main, 4, -13.5, 6, 5, ['dark', 'bare'], { skip: 0.3 });

// The split bow
const bow = (s) => {
  const P = (x, y, wi, wo, zt, zs, zl, zb) => [x, [[y - wi, zt], [y + wo * 0.35, zt], [y + wo, zs], [y + wo, zl], [y + wo * 0.3, zb], [y - wi, zb]].map(([a, b]) => [a * s, b])];
  const h = loft([
    P(3.5, 1.45, 0.5, 1.05, 1.05, 0.45, -0.45, -1.35), P(8, 1.4, 0.52, 0.95, 0.95, 0.4, -0.42, -1.25), P(14, 1.28, 0.48, 0.72, 0.66, 0.26, -0.4, -0.98), P(18.6, 1.12, 0.36, 0.42, 0.28, 0.06, -0.36, -0.66), P(20.6, 1.02, 0.22, 0.16, 0.02, -0.08, -0.3, -0.42),
  ], ['hull', 'hull', 'hull', 'dark', 'dark', 'dark']);
  plate(h, 0, 5.2, 19.6, 2, (x, r) => (x > 11 && x < 18.6 ? 'red' : pick(tones)), { lights: 0.1 });
  plate(h, 1, 5.2, 19.8, 2, (x, r) => (r === 0 && x > 7 && x < 16 ? 'red' : pick(tones)), { thick: [0.03, 0.1] });
  plate(h, 2, 5.2, 19.6, 2, tones, { lights: 0.4 }); plate(h, 3, 5.2, 19, 3, ['dark', 'bare', 'dark'], { skip: 0.22 }); plate(h, 5, 5.2, 19, 3, ['dark', 'gun'], { skip: 0.3 });
  // Its cutting edge, in bone
  for (let x = 15.6; x < 18.4; x += 0.9) { const f = spot(h, 2, x, 0.5); block(shift(f, 0, 0, 0.07), [[-0.28, -f.len * 0.42], [0.1, -f.len * 0.42], [0.34, f.len * 0.42], [-0.04, f.len * 0.42]], 0.05, 'bone', 0.012); }
  // Cheek armor that overlaps it
  const c = loft([P(4.6, 1.9, 0.3, 0.98, 0.72, 0.32, -0.5, -0.95), P(7.5, 1.85, 0.3, 0.9, 0.7, 0.3, -0.5, -0.95), P(10.2, 1.72, 0.2, 0.62, 0.46, 0.16, -0.42, -0.7), P(11.2, 1.7, 0.1, 0.38, 0.3, 0.05, -0.36, -0.5)], ['red', 'red', 'hull', 'dark', 'dark', 'dark']);
  plate(c, 1, 4.8, 10.8, 1, () => 'red', { fill: 0.86, busy: 0.7 }); plate(c, 2, 4.8, 10.8, 2, tones, { lights: 0.5 });
};
both(bow);
// The great gun
{
  tube([5, 0, 0.0], [17.4, 0, -0.16], [[0, 0.62], [0.2, 0.62], [0.21, 0.46], [0.55, 0.44], [0.56, 0.36], [1, 0.3]], 'gun', 16, 'pit');
  for (let i = 0; i < 13; i++) { const x = 6.2 + i * 0.86, r = x < 7.4 ? 0.74 : x < 11.8 ? 0.6 : 0.47, z = -0.013 * (x - 5); tube([x, 0, z], [x + 0.34, 0, z], [[0, r * 0.94], [0.15, r], [0.85, r], [1, r * 0.94]], i % 3 === 1 ? 'red' : 'dark', 16); if (i > 1) tube([x + 0.42, 0, z], [x + 0.52, 0, z], [[0, r * 0.86], [1, r * 0.86]], 'core', 16); }
  tube([17.3, 0, -0.16], [18.3, 0, -0.17], [[0, 0.44], [0.2, 0.5], [0.85, 0.5], [1, 0.42]], 'bare', 8, 'pit'); tube([18.29, 0, -0.17], [18.32, 0, -0.17], [[0, 0.24], [1, 0.2]], 'core', 16);
  for (const x of [7.2, 10.4, 13.6, 16.2]) block(world(x, 0, -0.55), rect(0.5, 2.1), 0.3, 'dark', 0.04); // braces between the halves
}

// The back: a ridge of armor in steps
isLid = true;
const ridge = loft([[-13.6, prof(1.35, 2.0, 1.55, 1.3, 1.1, 0.62)], [-9.5, prof(1.6, 2.35, 1.7, 1.3, 1.1, 0.6)], [-3.6, prof(1.5, 2.2, 1.6, 1.2, 1.0, 0.6)], [-3.2, prof(1.45, 1.85, 1.45, 1.15, 0.9, 0.62)], [2.2, prof(1.25, 1.62, 1.3, 1.0, 0.7, 0.62)], [2.6, prof(1.2, 1.36, 1.15, 0.85, 0.6, 0.62)], [5.6, prof(0.95, 1.08, 0.9, 0.7, 0.4, 0.6)], [6.6, prof(0.7, 0.8, 0.7, 0.55, 0.3, 0.6)]], ['red', 'red', 'hull', 'dark', 'dark', 'dark', 'hull', 'red']);
plate(ridge, 0, -13.4, 6.4, 2, (x) => (rnd() < 0.8 ? 'red' : 'hull'), { lights: 0.05, busy: 0.6 });
both((s) => { plate(ridge, s > 0 ? 1 : 7, -13.4, 6.4, 1, () => (rnd() < 0.85 ? 'red' : 'dark'), { fill: 0.88, lights: 0.3 }); plate(ridge, s > 0 ? 2 : 6, -13.4, 6, 1, ['dark', 'hull'], { lights: 0.5 }); });
both((s) => { for (let x = -2.6; x < 2; x += 0.62) { const f = spot(ridge, s > 0 ? 1 : 7, x, 0.5); block(shift(f, 0, 0, 0.09), [[-0.2, -f.len * 0.3], [0.02, -f.len * 0.3], [0.2, f.len * 0.3], [-0.02, f.len * 0.3]], 0.03, 'bone', 0.008); } });

// ---------- the tower
{
  const T = (x, l, w, z, h, sweep, key = 'hull') => loft([[x - l / 2, prof(w * 0.8, z + h * 0.9, z + h * 0.5, z, z - 0.1, 0.7, 0.9)], [x + l * 0.2, prof(w, z + h, z + h * 0.55, z, z - 0.1, 0.7, 0.9)], [x + l / 2, prof(w * 0.62, z + h * (1 - sweep), z + h * 0.3, z, z - 0.1, 0.7, 0.9)]], key);
  const steps = [T(-8.2, 4.6, 1.25, 2.2, 0.8, 0.55), T(-8.5, 3.3, 1.02, 2.95, 0.65, 0.4, 'red'), T(-8.7, 2.3, 0.86, 3.55, 0.6, 0.35), T(-8.8, 1.6, 1.08, 4.1, 0.36, 0.3, 'dark'), T(-8.9, 1.0, 0.55, 4.42, 0.4, 0.4, 'red')];
  steps.forEach((t, i) => {
    both((s) => { plate(t, s > 0 ? 1 : 7, t.x0 + 0.1, t.x1 - 0.1, 1, i % 2 ? ['red', 'red', 'hull'] : ['hull', 'dark'], { fill: 0.8, long: [0.3, 0.7], thick: [0.02, 0.06], lights: 0.2 }); for (let x = t.x0 + 0.2; x < t.x1 - 0.15; x += 0.12) if (rnd() < 0.75) block(spot(t, s > 0 ? 2 : 6, x, 0.4), rect(0.07, 0.05), 0.02, 'window', 0.002); });
    plate(t, 0, t.x0 + 0.1, t.x1 - 0.1, 2, ['hull', 'dark', 'bare'], { long: [0.3, 0.8], thick: [0.02, 0.06] });
  });
  // The bridge's own window, a bright strip
  for (const s of [-1, 1]) block(frame([-7.98, s * 0.36, 4.3], [-0.35, s * 1, 0], [0.4, 0, 1]), rect(0.62, 0.07), 0.05, 'white', 0.006);
  for (const [x, y, h] of [[-9.1, 0.2, 1.5], [-9.2, -0.22, 1.1], [-8.75, 0, 0.7]]) { tube([x, y, 4.75], [x - 0.12, y, 4.8 + h], [[0, 0.04], [0.5, 0.022], [1, 0.01]], 'gun', 6); block(world(x - 0.05, y, 4.8 + h * 0.4), rect(0.3, 0.05), 0.04, 'gun', 0.01); }
  block(world(-9.32, 0.2, 6.26), rect(0.05, 0.05), 0.05, 'signal', 0.01);
  both((s) => { tube([-9.6, s * 0.8, 3.5], [-10.4, s * 1.55, 3.9], [[0, 0.09], [1, 0.06]], 'gun', 8); block(frame([-10.4, s * 1.55, 3.9], [0.2, 1 * s, 0.1], [0, 0, 1]), disk(0.42, 10), 0.09, 'bare', 0.03); });
}

// ---------- turrets
function turret(f, s, { barrels = 3, key = 'gun', aim = 0, up = 0.05 } = {}) {
  const c = cos(aim), q = sin(aim), g = { ...f, u: add3(mul3(f.u, c), mul3(f.v, q)), v: add3(mul3(f.u, -q), mul3(f.v, c)) };
  block(f, disk(0.62 * s, 16), 0.12 * s, 'dark', 0.03 * s);
  const b = shift(g, 0, 0, 0.12 * s);
  block(b, [[-0.75, -0.42], [-0.35, -0.6], [0.4, -0.55], [0.68, -0.34], [0.68, 0.34], [0.4, 0.55], [-0.35, 0.6], [-0.75, 0.42]].map(([x, y]) => [x * s, y * s]), 0.34 * s, key, 0.07 * s, 0.84);
  block(shift(b, -0.18 * s, 0, 0.34 * s), rect(0.55 * s, 0.6 * s, 0.1 * s), 0.09 * s, 'red', 0.02 * s);
  block(shift(b, -0.7 * s, 0, 0.05), rect(0.3 * s, 0.6 * s, 0.05 * s), 0.24 * s, 'dark', 0.03 * s);
  for (let i = 0; i < barrels; i++) { const y = (i - (barrels - 1) / 2) * 0.27 * s, a = to(b, 0.5 * s, y, 0.19 * s), e = to(b, 2.05 * s, y, (0.19 + up * 1.5) * s); tube(a, e, [[0, 0.1 * s], [0.28, 0.1 * s], [0.3, 0.062 * s], [0.84, 0.052 * s], [0.85, 0.078 * s], [1, 0.074 * s]], 'gun', 10, 'pit'); }
}
const top = (h, x) => spot(h, 0, x, 0.5);
const upright = (f) => { const u = f.u[0] < 0 ? mul3(f.u, -1) : f.u; return { ...f, u, v: cross(f.n, u) }; };
turret(shift(upright(top(ridge, 4.3)), 0, 0, 0.05), 0.82); turret(shift(upright(top(ridge, 0.4)), 0, 0, 0.05), 1.0); turret(shift(upright(top(ridge, -4.4)), 0, 0, 0.05), 1.0, { up: 0.1 });
turret(shift(upright(top(ridge, -12.3)), 0, 0, 0.05), 0.95, { aim: PI });
both((s) => { for (const x of [-10.9, -5.2, -2.0, 2.2]) turret(shift(world(x, s * 2.12, spot(main, s > 0 ? 1 : 7, x, 0.5).o[2]), 0, 0, 0.12), 0.52, { barrels: 2, aim: s * (x < -10 ? 2.5 : 0.35) }); isLid = false; turret(world(8.6, s * 1.42, 0.98), 0.45, { barrels: 2, aim: s * 0.12 }); isLid = true; });
isLid = false;

// ---------- broadsides: a bay on each side, with eight guns in it
both((s) => {
  const box = (y0, y1, a, b) => [[y0, b], [y1 - 0.35, b], [y1, b - 0.4], [y1, a + 0.35], [y1 - 0.45, a], [y0, a]].map(([y, z]) => [y * s, z]);
  const roof = loft([[-9.6, box(2.5, 3.5, 0.32, 0.86)], [-8.9, box(2.5, 4.1, 0.32, 1.0)], [-0.6, box(2.4, 3.95, 0.3, 0.92)], [1.2, box(2.2, 3.95, 0.28, 0.86)]].map(([x, p]) => [x, p]), 'hull');
  const floor2 = loft([[-9.6, box(2.5, 3.4, -1.15, -0.5)], [-8.9, box(2.5, 4.0, -1.3, -0.5)], [-0.6, box(2.4, 3.85, -1.2, -0.48)], [1.2, box(2.2, 3.85, -1.1, -0.45)]], 'dark');
  plate(roof, 0, -9.4, 1.0, 2, (x) => (x > -3.4 || x < -8 ? 'red' : pick(tones)), { fill: 0.9 }); plate(roof, 1, -9.4, 1.0, 1, () => 'red', { fill: 0.84, busy: 0.3, lights: 0.4 });
  plate(floor2, 2, -9.4, 1.0, 1, tones, { fill: 0.86, lights: 0.4 }); plate(floor2, 3, -9.4, 0.9, 2, ['dark', 'bare'], {});
  for (let i = 0; i <= 8; i++) block(world(-8.75 + i * 1.0, s * 3.36, -0.55), rect(0.15, 0.95, 0.03), 0.98, i % 4 === 0 ? 'bare' : 'dark', 0.02);
  for (let i = 0; i < 8; i++) { if (i === 7 && s > 0) continue; /* the gun that the game draws and turns is there */ const x = -8.25 + i; block(world(x, s * 3.05, -0.4), rect(0.62, 0.5, 0.06), 0.62, 'gun', 0.05); for (const d of [0.14, -0.14]) tube([x + d, s * 3.2, -0.05], [x + d, s * 4.85, -0.03], [[0, 0.1], [0.45, 0.1], [0.47, 0.065], [0.86, 0.06], [0.87, 0.085], [1, 0.08]], 'gun', 8, 'pit'); block(world(x, s * 2.95, 0.23), rect(0.4, 0.06), 0.02, 'window', 0.003); }
  // Missile hatches ahead of the bay
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const f = spot(main, s > 0 ? 2 : 6, 2.0 + i * 0.52, 0.28 + j * 0.44); block(shift(f, 0, 0, 0.1), rect(0.42, 0.34, 0.05), 0.07, 'bare', 0.02); block(shift(f, 0, 0, 0.17), rect(0.2, 0.14, 0.04), 0.015, 'red', 0.004); }
});

// ---------- engines
{
  const E = loft([[-17.4, prof(1.95, 1.35, 0.7, -0.75, -1.4, 0.62, 0.6)], [-16.6, prof(2.2, 1.6, 0.8, -0.85, -1.65, 0.62, 0.6)], [-14.2, prof(2.25, 1.65, 0.8, -0.8, -1.7, 0.6, 0.6)], [-13.4, prof(2.0, 1.4, 0.7, -0.7, -1.5, 0.6, 0.6)]], 'dark');
  for (const k of [0, 1, 2, 3, 4, 5, 6, 7]) plate(E, k, -17.3, -13.5, k % 4 === 0 ? 3 : 2, ['dark', 'hull', 'bare'], { long: [0.35, 1.0], thick: [0.04, 0.16], lights: 0.08 });
  const nozzle = (x, y, z, r) => { tube([x, y, z], [x - 1.0 * r - 0.2, y, z], [[0, r * 0.82], [0.35, r * 0.95], [0.9, r * 1.05], [1, r]], 'gun', 20, 'pit'); for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI; tube([x - 0.2, y + cos(a) * r * 1.0, z + sin(a) * r * 1.0], [x - 0.95 * r - 0.1, y + cos(a) * r * 1.1, z + sin(a) * r * 1.1], [[0, 0.06], [1, 0.045]], 'dark', 6); } tube([x - 1.0 * r - 0.19, y, z], [x - 1.0 * r - 0.23, y, z], [[0, r * 0.84], [1, r * 0.8]], 'drive', 24); };
  for (const y of [-0.98, 0.98]) for (const z of [-0.62, 0.72]) nozzle(-17.3, y, z, 0.62);
  both((s) => {
    // Outer engines on short wings
    const P = (x, w, h, y = 4.1, z = -0.1) => [x, disk(1, 8, PI / 8).map(([a, b]) => [(y + a * w) * s, z + b * h])];
    const pod = loft([P(-18.0, 0.66, 0.66), P(-17.2, 0.86, 0.86), P(-13.2, 0.92, 0.92), P(-11.2, 0.72, 0.72), P(-9.9, 0.34, 0.36)], 'hull', { cap: 'red' });
    for (let k = 0; k < 8; k++) plate(pod, k, -17.9, -10.2, 1, (x) => (x > -13 ? 'red' : pick(tones)), { fill: 0.9, long: [0.4, 1.2], thick: [0.03, 0.1], lights: 0.12 });
    for (const x of [-16.6, -16.0, -15.4]) tube([x, s * 4.1, -0.1], [x + 0.26, s * 4.1, -0.1], [[0, 1.0], [0.2, 1.06], [0.8, 1.06], [1, 1.0]], 'dark', 8);
    nozzle(-17.9, s * 4.1, -0.1, 0.62);
    const wing = loft([[-16.2, [[1.8, 0.1], [3.6, 0.1], [3.6, -0.3], [1.8, -0.4]].map(([y, z]) => [y * s, z])], [-12.6, [[1.8, 0.35], [3.6, 0.2], [3.6, -0.35], [1.8, -0.55]].map(([y, z]) => [y * s, z])], [-11.4, [[1.8, 0.2], [3.4, 0.0], [3.4, -0.2], [1.8, -0.4]].map(([y, z]) => [y * s, z])]], 'dark');
    plate(wing, 0, -16, -11.6, 3, tones, { long: [0.4, 1.0] });
    // Swept fins, one up and one down
    const fin = (y0, z0, dy, dz, l, key) => { const o = [-13.4, s * y0, z0], u = [1, 0, 0], v = unit([0, s * dy, dz]), f = frame(add3(o, [0, 0, 0]), u, v); block(shift(f, 0, 0, -0.07), [[0.9, 0], [-1.5, 0], [-3.9, l], [-2.7, l], [-1.6, l * 0.72]].map(([a, b]) => [a, s > 0 ? b : b]), 0.14, key, 0.04); for (let i = 0; i < 5; i++) block(shift(f, -1.0 - i * 0.42, l * (0.2 + i * 0.13), 0.07), rect(0.8, 0.07), 0.03, 'pit', 0.004); block(shift(f, -3.2, l * 0.95, 0.07), rect(0.8, 0.14), 0.04, 'bone', 0.01); block(shift(f, -3.86, l * 0.98, 0), rect(0.08, 0.08), 0.12, 'signal', 0.01); };
    fin(4.6, 0.55, 0.62, 0.78, 2.5, 'red'); fin(4.7, -0.7, 0.8, -0.6, 2.0, 'hull');
  });
}
// Below: a keel with a hangar's lights
{
  const keel = loft([[-10.5, prof(1.0, -1.6, -1.8, -2.2, -2.45, 0.9, 0.6)], [-6, prof(1.35, -1.7, -1.9, -2.5, -2.85, 0.9, 0.6)], [0.5, prof(1.1, -1.6, -1.8, -2.25, -2.5, 0.9, 0.6)], [3.0, prof(0.6, -1.4, -1.5, -1.75, -1.9, 0.9, 0.6)]], 'dark');
  both((s) => { plate(keel, s > 0 ? 2 : 6, -10.3, 2.8, 1, ['bare', 'dark', 'hull'], { lights: 0.6 }); plate(keel, s > 0 ? 3 : 5, -10.3, 2.8, 1, ['dark', 'red'], {}); });
}
// Pipes along the flanks, and thin masts on the bow
both((s) => { for (const [y, z, r] of [[2.45, -1.0, 0.07], [2.3, -1.17, 0.05]]) tube([-13, s * y, z], [5, s * (y - 0.45), z + 0.1], [[0, r], [1, r]], 'gun', 6); for (const d of [0, 0.25]) tube([20.2, s * (1.02 + d * 0.3), -0.12 - d * 0.6], [22.6 - d * 3, s * (1.0 + d * 0.3), -0.1 - d * 0.6], [[0, 0.045], [0.4, 0.03], [1, 0.012]], 'gun', 6); });

// ---------- the shoulders: armor that closes the hull around the slanted bow of the deck
both((s) => {
  const box = (y0, y1, a, b) => [[y0, b], [y1 - 0.3, b], [y1, b - 0.3], [y1, a + 0.3], [y1 - 0.3, a], [y0, a]].map(([y, z]) => [y * s, z]);
  const h = loft([[1.0, box(2.0, 4.12, -0.95, 0.84)], [1.95, box(1.7, 4.12, -0.95, 0.84)], [4.62, box(0.9, 1.98, -0.75, 0.82)], [5.3, box(0.8, 1.5, -0.6, 0.8)]], 'hull');
  plate(h, 0, 1.1, 5.1, 2, (x) => (x < 3 ? 'red' : pick(tones)), { fill: 0.9 }); plate(h, 1, 1.1, 5.1, 1, () => 'red', { fill: 0.84 }); plate(h, 2, 1.1, 5.1, 2, tones, { lights: 0.6 }); plate(h, 3, 1.1, 5.1, 1, ['dark', 'bare'], {});
});

// ---------- the deck, in the units of the game: x along the ship, y down the screen, as in live/space.blood
const U = 0.42, X0 = -9.1, WIDE = 32, DEEP = 18, BOW = 6, FLOOR = 0.03, HIGH = 0.95, INNER = 0.8;
const WALLS = [[0, 6, 9, 0.5], [13, 6, 9, 0.5], [0, 11.5, 9, 0.5], [13, 11.5, 9, 0.5], [21.5, 0, 0.5, 7], [21.5, 11, 0.5, 7]];
const GUN = [3.5, 3], AIR = [3.5, 15], HELM = [25, 13.5], SEAT = [28.5, 9], GUNNER = [18.5, 2.5];
const DECK = [[0, 0], [WIDE - BOW, 0], [WIDE, BOW], [WIDE, DEEP - BOW], [WIDE - BOW, DEEP], [0, DEEP]], ENGINE = [[-12, 4], [-0.5, 4], [-0.5, 14], [-12, 14]];
const G = ([x, y]) => [X0 + x * U, (DEEP / 2 - y) * U];
/** An outline that is larger by `by` on every side. It has to be convex and go around clockwise on the screen. */
function grow(pts, by) {
  const n = pts.length, line = (i) => { const a = pts[i], b = pts[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]), q = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; return { q, d: q[0] * a[0] + q[1] * a[1] + by }; };
  return pts.map((_, i) => { const a = line((i + n - 1) % n), b = line(i), det = a.q[0] * b.q[1] - a.q[1] * b.q[0]; return [(a.d * b.q[1] - b.d * a.q[1]) / det, (a.q[0] * b.d - b.q[0] * a.d) / det]; });
}
if (open) {
  // Everything above the floor goes, where the rooms are: each face is cut along the sides of the rooms, and what is inside is dropped.
  const holes = [grow(DECK, 0.3), grow(ENGINE, 0.3)].map((pts) => {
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

  // Floors: plates of two units, each room in its own tone
  block(at(-0.1), grow(DECK, 0.35).map(G), 0.1 + FLOOR - 0.012, 'pit', 0); block(at(-0.1), grow(ENGINE, 0.35).map(G), 0.1 + FLOOR - 0.012, 'pit', 0);
  const clipTo = (poly, bounds) => { let p = poly.map(([x, y]) => [x, y, 0]); bounds.forEach((a, i) => { const b = bounds[(i + 1) % bounds.length], n = unit([b[1] - a[1], a[0] - b[0], 0]); p = half(p, n, n[0] * a[0] + n[1] * a[1], -1); }); return real(p) ? p.map(([x, y]) => [x, y]) : null; };
  const tiles = (x0, y0, x1, y1, w, d, keys, bounds) => { for (let x = x0; x < x1 - 0.01; x += w) for (let y = y0; y < y1 - 0.01; y += d) { const g = 0.035, a = min(x + w, x1), b = min(y + d, y1); const p = clipTo([[x + g, y + g], [a - g, y + g], [a - g, b - g], [x + g, b - g]], bounds); if (p) block(at(0.01), p.map(G), 0.02 + rnd() * 0.004, pick(keys), 0.004); } };
  tiles(0, 0, 21.5, 6, 2, 2, ['deck', 'deck', 'deck2'], DECK); tiles(0, 12, 21.5, 18, 2, 2, ['deck', 'deck', 'deck2'], DECK);
  tiles(0, 6.5, 21.5, 11.5, 3, 1.25, ['deck3', 'deck3', 'deck'], DECK); tiles(22, 0, 32, 18, 2, 2, ['deck', 'deck2', 'deck3'], DECK); tiles(-12, 4, -0.5, 14, 1.5, 1.5, ['deck2', 'pit', 'deck2'], ENGINE);
  for (const y of [6, 11.5]) tiles(9, y, 13, y + 0.5, 4, 0.5, ['deck3'], DECK); tiles(21.5, 7, 22, 11, 0.5, 4, ['deck3'], DECK);
  const top0 = 0.034;
  // A line of light along the hall, and stripes where the doors are
  for (const y of [6.72, 11.18]) for (const [a, b] of [[0.3, 8.7], [13.3, 21.2]]) put(a, y, b - a, 0.07, top0, 0.012, 'glowline', 0);
  const stripes = (x, y, w, d, n) => { for (let i = 0; i < n; i++) { const wide = w > d, l = (wide ? w : d) / n, s = i * l; const p = wide ? [[x + s, y + d], [x + s + l * 0.5, y + d], [x + s + l * 0.85, y], [x + s + l * 0.35, y]] : [[x, y + s], [x, y + s + l * 0.5], [x + w, y + s + l * 0.85], [x + w, y + s + l * 0.35]]; block(at(top0), p.map(G), 0.006, 'bonedim', 0); } };
  stripes(9.1, 6.05, 3.8, 0.4, 7); stripes(9.1, 11.55, 3.8, 0.4, 7); stripes(21.55, 7.1, 0.4, 3.8, 7);

  // Walls between the rooms: just as wide as in the game, with a red cap and lamps along their feet
  for (const [x, y, w, d] of WALLS) {
    put(x, y, w, d, 0, INNER, 'wall', 0.025);
    const wide = w > d, n = round((wide ? w : d) / 1.5), l = (wide ? w : d) / n;
    for (let i = 0; i < n; i++) wide ? put(x + i * l + 0.06, y + 0.1, l - 0.12, d - 0.2, INNER, 0.03, i % 3 === 1 ? 'bare' : 'red', 0.01) : put(x + 0.1, y + i * l + 0.06, w - 0.2, l - 0.12, INNER, 0.03, i % 3 === 1 ? 'bare' : 'red', 0.01);
  }
  // Posts of the doors, inside the ends of the walls
  for (const [x, y] of [[8.5, 6], [13, 6], [8.5, 11.5], [13, 11.5]]) { put(x, y, 0.5, 0.5, INNER, 0.07, 'gun', 0.02); put(x + 0.17, y + 0.12, 0.16, 0.26, INNER + 0.07, 0.01, 'signal', 0); }
  for (const y of [6.5, 11]) { put(21.5, y, 0.5, 0.5, INNER, 0.07, 'gun', 0.02); put(21.62, y + 0.17, 0.26, 0.16, INNER + 0.07, 0.01, 'signal', 0); }

  // The hull around them, half a unit thick
  const wallAround = (pts, skip = -1) => { const wide = grow(pts, 0.5); pts.forEach((a, i) => { if (i === skip) return; const j = (i + 1) % pts.length, b = pts[j], c = wide[j], d = wide[i]; block(at(-0.1), [a, b, c, d].map(G), HIGH + 0.1, 'wall', 0.02); const len = hypot(b[0] - a[0], b[1] - a[1]), n = round(len / 2); for (let k = 0; k < n; k++) { const t0 = (k + 0.04) / n, t1 = (k + 0.96) / n, q = (u, w) => { const p = lerp(a, b, u), r = lerp(d, c, u); return lerp(p, r, w); }; block(at(HIGH), [q(t0, 0.18), q(t1, 0.18), q(t1, 0.82), q(t0, 0.82)].map(G), 0.03, k % 4 === 1 ? 'bare' : 'red', 0.01); } }); };
  wallAround(DECK); wallAround(ENGINE, 1);
  // The door between the hall and the engines, shut
  put(-0.5, 6.6, 0.5, 4.8, HIGH, 0.06, 'dark', 0.02); for (const y of [6.8, 9.1]) put(-0.42, y, 0.34, 2.1, HIGH + 0.06, 0.03, 'bone', 0.01); put(-0.36, 8.93, 0.22, 0.14, HIGH + 0.06, 0.04, 'signal', 0);

  // Sockets: a round plate that is sunk into the floor
  const cable = (pts) => { for (let i = 0; i < pts.length - 1; i++) { const a = [...G(pts[i]), top0 + 0.012], b = [...G(pts[i + 1]), top0 + 0.012]; for (const o of [-0.045, 0.045]) { const f = abs(a[0] - b[0]) > abs(a[1] - b[1]) ? [0, o, 0] : [o, 0, 0]; tube(add3(a, f), add3(b, f), [[0, 0.024], [1, 0.024]], o < 0 ? 'pit' : 'cable', 6); } } };
  for (const p of [GUN, AIR, HELM]) {
    disc(p, 1.55, top0, 0.01, 'dark'); ring(p, 1.24, 1.42, top0 + 0.01, 0.01, 'gun'); disc(p, 1.18, top0 + 0.01, 0.004, 'pit', 0);
  }

  // The gun room: the breeches of the broadside in the wall, shells in racks, and where to stand
  for (let i = 0; i < 8; i++) for (const side of [-1, 1]) { const x = (-8.25 + i - X0) / U, y = side < 0 ? 0 : 18; if (i === 7 && side < 0) continue; put(x - 0.62, side < 0 ? -0.5 : 18, 1.24, 0.5, HIGH + 0.02, 0.09, 'gun', 0.04); put(x - 0.42, side < 0 ? 0 : 17.72, 0.84, 0.28, 0, 0.55, 'gun', 0.05); put(x - 0.12, side < 0 ? 0.28 : 17.66, 0.24, 0.06, 0.3, 0.12, side < 0 ? 'signal' : 'window', 0); }
  for (let i = 0; i < 9; i++) { const [x, y] = G([14.0 + i * 0.52, 5.72]); tube([x, y, top0], [x, y, 0.42], [[0, 0.07], [0.7, 0.07], [1, 0.02]], i % 3 ? 'bone' : 'red', 10); }
  disc(GUNNER, 1.5, top0, 0.012, 'dark'); ring(GUNNER, 1.28, 1.42, top0 + 0.012, 0.008, 'bonedim'); 
  put(17.6, 0, 1.8, 0.4, 0, 0.5, 'dark', 0.04); put(17.75, 0.06, 1.5, 0.22, 0.5, 0.012, 'screen', 0);
  cable([[4.9, 3], [17.1, 3]]);

  // The air pump: two fans in the floor and tanks along the wall
  for (const [x, r] of [[9.2, 1.9], [14.2, 1.9]]) { const p = [x, 15]; disc(p, r + 0.35, top0, 0.012, 'dark'); disc(p, r, top0 + 0.012, 0.003, 'well', 0); for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI, [cx, cy] = G(p), P = (t, q) => [cx + cos(t) * q * U, cy + sin(t) * q * U]; block(at(top0 + 0.016), [P(a, 0.35), P(a + 0.12, r * 0.95), P(a + 0.5, r * 0.9), P(a + 0.9, 0.35)], 0.01, 'hull', 0.002); } ring(p, r, r + 0.16, top0 + 0.012, 0.03, 'gun'); disc(p, 0.45, top0 + 0.02, 0.03, 'dark', 0.01); for (const q of [0.66]) ring(p, r * q, r * q + 0.07, top0 + 0.03, 0.01, 'gun'); }
  for (let i = 0; i < 6; i++) { const x = 1.0 + i * 1.42; const a = [...G([x, 12.28]), 0.2], b = [...G([x + 1.2, 12.28]), 0.2]; tube(a, b, [[0, 0.05], [0.1, 0.11], [0.9, 0.11], [1, 0.05]], i % 2 ? 'bare' : 'air', 12); }
  cable([[4.9, 15], [6.9, 15]]); cable([[11.5, 15], [11.9, 15]]);

  // The helm: desks along the bow, that leave the floor free, and a round place at the wheel
  put(31.45, 6.4, 0.55, 5.2, 0, 0.5, 'dark', 0.04); for (let i = 0; i < 4; i++) put(31.55, 6.65 + i * 1.22, 0.34, 1.0, 0.5, 0.012, i % 3 ? 'screen' : 'window', 0);
  for (const s of [-1, 1]) { const Y = (y) => (s < 0 ? y : DEEP - y), q = (t, w) => [26 + 6 * t - w * 0.707, Y(6 * t + w * 0.707)]; block(at(0), [q(0.12, 0), q(0.88, 0), q(0.88, 0.45), q(0.12, 0.45)].map(G), 0.46, 'dark', 0.04); for (let i = 0; i < 5; i++) { const t = 0.16 + i * 0.14; block(at(0.46), [q(t, 0.1), q(t + 0.11, 0.1), q(t + 0.11, 0.33), q(t, 0.33)].map(G), 0.012, i % 2 ? 'screen' : 'screen2', 0); } }
  disc(SEAT, 2.7, top0, 0.01, 'dark'); ring(SEAT, 2.48, 2.58, top0 + 0.01, 0.008, 'glowline');
  cable([[25, 12.1], [25, 9], [25.8, 9]]);

  // The engine room: a reactor, its pipes, and a machine on each side
  const R = [-6.4, 9]; disc(R, 2.5, top0, 0.12, 'dark', 0.04); disc(R, 1.95, 0.15, 0.4, 'bare', 0.08); ring(R, 1.2, 1.62, 0.55, 0.12, 'red'); disc(R, 1.12, 0.55, 0.05, 'core', 0.02); for (let i = 0; i < 8; i++) ring(R, 0.5, 1.7, 0.6, 0.07, 'gun', i / 8, i / 8 + 0.025, 1); disc(R, 0.5, 0.6, 0.12, 'gun', 0.03);
  for (const y of [4.7, 13.3]) for (let i = 0; i < 3; i++) { put(-11.4 + i * 3.6, y - 0.7, 3.1, 1.4, 0, 0.6, i === 1 ? 'bare' : 'dark', 0.06); for (let k = 0; k < 5; k++) put(-11.1 + i * 3.6 + k * 0.5, y - 0.45, 0.22, 0.9, 0.6, 0.02, k === 2 && i !== 1 ? 'signal' : 'pit', 0.002); }
  for (const y of [7.6, 9, 10.4]) { const a = [...G([-11.9, y]), 0.3], b = [...G([-8.2, y]), 0.3]; tube(a, b, [[0, 0.13], [0.2, 0.13], [0.21, 0.17], [0.3, 0.17], [0.31, 0.13], [0.7, 0.13], [0.71, 0.17], [0.8, 0.17], [0.81, 0.13], [1, 0.13]], y === 9 ? 'red' : 'gun', 12); }

  const lamp = (x, y, hex, energy, z = 0.75, size = 0.25) => { const l = D.lights.new('lamp', 'POINT'); l.energy = energy; l.color = linear(hex); l.shadow_soft_size = size; const ob = D.objects.new('lamp', l); ob.location = [...G([x, y]), z]; scene.collection.objects.link(ob); };
  lamp(5, 3, '#ff5a40', 9); lamp(11, 3, '#ffb27a', 9); lamp(17, 3, '#ff5a40', 9);
  lamp(5, 15, '#5fd0c8', 8); lamp(11.7, 15, '#7fd8ff', 9); lamp(18, 15, '#5fd0c8', 8);
  lamp(4, 9, '#ffd9b0', 8); lamp(11, 9, '#ffd9b0', 9); lamp(18, 9, '#ffd9b0', 8);
  lamp(24.5, 4.5, '#8fb8ff', 10); lamp(24.5, 13.5, '#8fb8ff', 10); lamp(28.5, 9, '#cfe0ff', 12, 1.2);
  lamp(-6.4, 9, '#ff4a26', 16, 1.0); lamp(-10.5, 9, '#ff7a4a', 5);
}

const mesh = D.meshes.new('battlecruiser');
mesh.from_pydata(V, [], F);
for (const m of slots) mesh.materials.append(m);
mesh.polygons.foreach_set('material_index', K);
mesh.update();
const ship = D.objects.new('battlecruiser', mesh); scene.collection.objects.link(ship);

// ---------- the stage: a dark room, a warm light ahead, a cold one behind
scene.render.engine = engine;
scene.view_settings.view_transform = 'AgX';
scene.view_settings.exposure = 0.35;
try { scene.view_settings.look = 'AgX - Medium High Contrast'; } catch {}
if (engine === 'BLENDER_EEVEE') { const ee = scene.eevee; ee.use_shadows = true; ee.use_raytracing = true; ee.shadow_ray_count = 2; ee.shadow_step_count = 8; }
const w = scene.world ?? (scene.world = D.worlds.new('air')); w.use_nodes = true;
const air = w.node_tree.nodes.get('Background'); air.inputs.get('Color').default_value = [0.55, 0.62, 0.8, 1]; air.inputs.get('Strength').default_value = 0.1;
{
  const fm = D.materials.new('floor'); fm.use_nodes = true; const b = fm.node_tree.nodes.get('Principled BSDF'); b.inputs.get('Base Color').default_value = [0.006, 0.006, 0.007, 1]; b.inputs.get('Roughness').default_value = 1; b.inputs.get('Specular IOR Level').default_value = 0;
  const g = D.meshes.new('floor'); g.from_pydata([[-300, -300, -7], [300, -300, -7], [300, 300, -7], [-300, 300, -7]], [], [[0, 1, 2, 3]]); g.update(); g.materials.append(fm); globalThis.ground = D.objects.new('floor', g); scene.collection.objects.link(ground);
}
const aimAt = (ob, p, t) => { const d = unit(sub(t, p)); ob.location = p; ob.rotation_euler = [Math.acos(-d[2]), 0, Math.atan2(d[0], -d[1]) + PI]; };
const sunny = (p, hex, energy, angle) => { const l = D.lights.new('sun', 'SUN'); l.energy = energy; l.angle = angle; l.color = linear(hex); l.shadow_maximum_resolution = 0.002; const ob = D.objects.new('sun', l); const d = unit(mul3(p, -1)); ob.rotation_euler = [Math.acos(-d[2]), 0, Math.atan2(d[0], -d[1]) + PI]; scene.collection.objects.link(ob); return ob; };
sunny([6, -9, 13], '#fff0de', 3.6, 0.06); sunny([-12, 14, 6], '#8fb4ff', 2.6, 0.1); sunny([14, 6, 3], '#ffd2b0', 0.8, 0.2);
const eye = D.objects.new('eye', D.cameras.new('eye')); eye.data.clip_end = 500; scene.collection.objects.link(eye); scene.camera = eye;
await ba.session.save({ path: `${out}/${name}.blend` });
/** What the picture for the game shows, in units of the game: from x to x, and from y to y. */
const FRAME = [-25, 77, -7, 25];
const looks = {
  hero: () => { eye.data.type = 'PERSP'; eye.data.lens = 60; aimAt(eye, [46, -46, 24], [3.6, 0, -0.9]); },
  back: () => { eye.data.type = 'PERSP'; eye.data.lens = 60; aimAt(eye, [-52, -34, 21], [-1.6, 0, -0.6]); },
  top: () => { eye.data.type = 'ORTHO'; eye.data.ortho_scale = 45; eye.location = [1.8, 0, 80]; eye.rotation_euler = [0, 0, 0]; ground.hide_render = true; air.inputs.get('Strength').default_value = 0.03; },
  // For the game: straight from above, with nothing behind it, and the light from the upper left
  game: () => { const [x0, x1, y0, y1] = FRAME; for (const ob of Array.from(D.objects)) if (ob.name.startsWith('sun')) D.objects.remove(ob); sunny([-6, 10, 13], '#fff0de', 2.6, 0.05); sunny([8, -8, 14], '#8fb4ff', 0.7, 0.2); eye.data.type = 'ORTHO'; eye.data.ortho_scale = (x1 - x0) * U; eye.location = [...G([(x0 + x1) / 2, (y0 + y1) / 2]), 80]; eye.rotation_euler = [0, 0, 0]; ground.hide_render = true; air.inputs.get('Strength').default_value = 0.12; scene.render.film_transparent = true; },
  inside: () => { ground.hide_render = false; scene.render.film_transparent = false; eye.data.type = 'PERSP'; eye.data.lens = 50; aimAt(eye, [8, -15, 17], [-2.6, -0.3, 0]); },
  near: () => { eye.data.type = 'PERSP'; eye.data.lens = 75; aimAt(eye, [12, -21, 10], [-5, 0, 1.2]); },
};
const made = {};
for (const v of views) {
  looks[v]();
  const isGame = v === 'game', size = isGame ? { width: (FRAME[1] - FRAME[0]) * scale, height: (FRAME[3] - FRAME[2]) * scale } : { width, height };
  const r = await ba.render.frame({ path: `${out}/${name}-${v}.png`, ...size, samples, engine, device: engine === 'CYCLES' ? 'CPU' : 'GPU', attach: 'none', ...(isGame ? {} : { bloom: { threshold: 1.2, strength: 0.2, size: 7 } }) });
  made[v] = r.elapsed_ms;
}
return { made, faces: F.length };
