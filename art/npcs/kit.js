// What every NPC and creature is built with. The machine half is the battlecruiser's own (cruiser.js), so that they look like one world.
const { PI, cos, sin, max, min, hypot, floor, round, abs } = Math;
let seed = 21;
export const reseed = (n) => { seed = n; };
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
  function putName() {} putName();
  reg(key, mat);
}
function light(key, hex, power) {
  const mat = D.materials.new(key); mat.use_nodes = true;
  const s = mat.node_tree.nodes.get('Principled BSDF');
  s.inputs.get('Base Color').default_value = [0, 0, 0, 1]; s.inputs.get('Emission Color').default_value = [...linear(hex), 1]; s.inputs.get('Emission Strength').default_value = power;
  reg(key, mat);
}
const edgeOf = { red: 'rededge', ochre: 'ochreedge', ...Object.fromEntries(['pit', 'window', 'white', 'drive', 'core', 'signal', 'pale', 'ember', 'hot', 'hottest'].map((v) => [v, v])) };
// ---------- one big mesh
const V = [], F = [], K = [], S = [];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => mul3(a, 1 / (hypot(...a) || 1)), lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
let smooth = false;
/** Adds a face that looks away from `from`. */
function face(ids, key, from) {
  const pts = ids.map((i) => V[i]);
  let n = [0, 0, 0]; pts.forEach((p, i) => { n = add3(n, cross(p, pts[(i + 1) % pts.length])); });
  const mid = mul3(pts.reduce(add3), 1 / pts.length);
  F.push(dot(n, sub(mid, from)) < 0 ? ids.toReversed() : ids); K.push(slot[key]); S.push(smooth);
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


// ---------- the start of a scene, and turning what was built into an object
export async function start({ width, height, samples }) {
  slots.length = 0; for (const k of Object.keys(slot)) delete slot[k];
  await ba.session.reset({ width, height, fps: 24 });
  for (const ob of Array.from(D.objects)) D.objects.remove(ob);
  armor('hull', '#4b4f5b', { rough: 0.5 }); armor('dark', '#2e3038', { rough: 0.55 }); armor('bare', '#74767c', { rough: 0.42, metal: 0.6 });
  armor('red', '#6f1a20', { chip: 0.3, under: '#5b5e66', rough: 0.44, metal: 0.15, vary: 0.16 }); armor('bone', '#d8d0c2', { chip: 0.5, under: '#5b5e66', rough: 0.5, metal: 0.05, vary: 0.1 });
  armor('edge', '#7d828e', { seams: 0, rough: 0.36, metal: 0.65, vary: 0.05 }); armor('rededge', '#94393e', { chip: 0.8, under: '#8b8f98', seams: 0, rough: 0.4, vary: 0.05 });
  armor('pit', '#131419', { rough: 0.7, metal: 0.2 }); armor('gun', '#5e6068', { rough: 0.38, metal: 0.7 });
  light('window', '#ffd9a0', 5); light('white', '#e6f0ff', 5); light('drive', '#5fb0ff', 3.2); light('core', '#ff4a26', 4); light('signal', '#ff3b30', 8);
  // The three families of docs/world.md. Only two lights: warm is heat, pale is an eye.
  armor('ochre', '#8f6a2a', { chip: 0.7, under: '#4a4038', rough: 0.55, metal: 0.1, vary: 0.22 }); armor('ochreedge', '#ad8440', { chip: 1.0, under: '#8b8f98', seams: 0, rough: 0.45, vary: 0.05 });
  armor('rust', '#5a3524', { chip: 0.6, under: '#33302f', rough: 0.75, metal: 0.2, vary: 0.25 });
  armor('gray', '#74767c', { rough: 0.42, metal: 0.4, vary: 0.16 }); armor('graydark', '#3d4047', { rough: 0.5, metal: 0.4 });
  light('pale', '#9fdcff', 3.2); light('ember', '#ff4a26', 2.2); light('hot', '#ff8a4a', 3.4); light('hottest', '#ffe2b8', 4);
  organic('shell', '#6a4c66', '#2a2030', { rough: 0.42, scale: 1, crack: 0.12, edge: '#b79aa8' }); organic('shelldark', '#43304a', '#1a141f', { rough: 0.42, scale: 1.2, crack: 0.1, edge: '#8a6f88' });
  organic('flesh', '#2c1f33', '#120d17', { rough: 0.28, scale: 2.2, crack: 0.08 }); organic('gum', '#6a2026', '#220a0f', { rough: 0.25, scale: 2.5, crack: 0.05 });
  organic('tooth', '#d8ccb6', '#7d6d58', { rough: 0.35, scale: 2, crack: 0.05 });
  organic('rock', '#575350', '#211e20', { rough: 0.95, scale: 0.8, crack: 0.1 });
  organic('belly', '#5a2430', '#20101a', { rough: 0.25, scale: 1.6, crack: 0, glow: '#ff4a26' });
  // For the relics: foam, polished steel, and a bit of the storm
  organic('foam', '#eef4f8', '#a9bccb', { rough: 0.6, scale: 2.4, crack: 0.03 }); armor('mirror', '#c9d3dc', { seams: 0.25, rough: 0.16, metal: 0.95, vary: 0.12 });
  organic('storm', '#3a1466', '#12071c', { rough: 0.08, scale: 1.7, crack: 0, glow: '#a84aff' });
  C.scene.cycles.samples = samples;
}
/** Shell, flesh and stone: two tones in clouds, pits and fine cracks. */
function organic(key, hex, deep, { rough, scale, crack, edge: rim, glow }) {
  const mat = D.materials.new(key); mat.use_nodes = true;
  const { nodes, links } = mat.node_tree, skin = nodes.get('Principled BSDF');
  const J = (a, b) => links.new(a, b), geo = nodes.new('ShaderNodeTexCoord').outputs.get('Object');
  const noise = (s, detail) => { const n = nodes.new('ShaderNodeTexNoise'); J(geo, n.inputs.get('Vector')); n.inputs.get('Scale').default_value = s * scale; n.inputs.get('Detail').default_value = detail; n.inputs.get('Roughness').default_value = 0.65; return n.outputs[0]; };
  const math = (operation, a, b) => { const n = nodes.new('ShaderNodeMath'); n.operation = operation; [a, b].forEach((v, i) => { if (v === undefined) return; if (typeof v === 'number') n.inputs[i].default_value = v; else J(v, n.inputs[i]); }); return n.outputs[0]; };
  const map = (v, a, b, x, y) => { const m = nodes.new('ShaderNodeMapRange'); J(v, m.inputs[0]); [a, b, x, y].forEach((q, i) => { m.inputs[i + 1].default_value = q; }); return m.outputs[0]; };
  const vor = nodes.new('ShaderNodeTexVoronoi'); vor.feature = 'DISTANCE_TO_EDGE'; vor.inputs.get('Scale').default_value = 1.7 * scale; J(geo, vor.inputs.get('Vector'));
  const cr = map(vor.outputs[0], 0, 0.05, 1, 0), big = noise(1.1, 8), fine = noise(9, 6);
  const mix = nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA';
  mix.inputs[6].default_value = [...linear(deep), 1]; mix.inputs[7].default_value = [...linear(hex), 1];
  const point = nodes.new('ShaderNodeNewGeometry').outputs.get('Pointiness');
  const edge = map(point, 0.46, 0.56, -0.35, 0.35);
  J(math('SUBTRACT', math('ADD', map(math('ADD', math('MULTIPLY', big, 0.7), math('MULTIPLY', fine, 0.3)), 0.36, 0.6, 0.05, 1), edge), math('MULTIPLY', cr, crack)), mix.inputs[0]);
  // Worn at its edges, as the armor is
  const worn = nodes.new('ShaderNodeMix'); worn.data_type = 'RGBA'; worn.inputs[7].default_value = [...linear(rim ?? hex), 1];
  J(mix.outputs[2], worn.inputs[6]); J(math('MULTIPLY', map(point, 0.52, 0.62, 0, 0.9), map(fine, 0.35, 0.55, 0.3, 1)), worn.inputs[0]); J(worn.outputs[2], skin.inputs.get('Base Color'));
  if (glow) { skin.inputs.get('Emission Color').default_value = [...linear(glow), 1]; J(map(math('ADD', math('MULTIPLY', big, 0.75), math('MULTIPLY', fine, 0.25)), 0.42, 0.64, 0.25, 4.5), skin.inputs.get('Emission Strength')); }
  J(map(fine, 0.3, 0.7, rough - 0.1, rough + 0.12), skin.inputs.get('Roughness'));
  const bump = nodes.new('ShaderNodeBump'); bump.inputs.get('Strength').default_value = 0.5; bump.inputs.get('Distance').default_value = 0.05 / scale;
  J(math('SUBTRACT', math('ADD', math('MULTIPLY', fine, 0.5), big), math('MULTIPLY', cr, crack)), bump.inputs.get('Height')); J(bump.outputs[0], skin.inputs.get('Normal'));
  reg(key, mat);
}
/** Makes an object of all that was built since the last one. */
export function done(name) {
  const mesh = D.meshes.new(name); mesh.from_pydata(V, [], F);
  for (const m of slots) mesh.materials.append(m);
  mesh.polygons.foreach_set('material_index', K); mesh.polygons.foreach_set('use_smooth', S); mesh.update();
  const ob = D.objects.new(name, mesh); C.scene.collection.objects.link(ob);
  V.length = F.length = K.length = S.length = 0;
  return ob;
}

// ---------- soft shapes
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise3(x, y, z) {
  const X = floor(x), Y = floor(y), Z = floor(z), e = (t) => t * t * (3 - 2 * t), u = e(x - X), v = e(y - Y), w = e(z - Z), L = (a, b, t) => a + (b - a) * t;
  const h = (i, j, k) => hash(X + i, Y + j, Z + k);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w) * 2 - 1;
}
export const clouds = (x, y, z, n = 5) => { let s = 0, a = 1, t = 0; for (let i = 0; i < n; i++) { s += a * noise3(x, y, z); t += a; a *= 0.5; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; } return s / t; };
/** A surface of nu by nv places, fn(u, v) with both from 0 to 1. `key` can depend on u and v. */
export function sheet(nu, nv, fn, key, { from, closed = false } = {}) {
  const at = V.length, wide = closed ? nu : nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i < wide; i++) V.push(fn(i / nu, j / nv));
  smooth = true;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = (i + 1) % wide; const k2 = closed ? k : i + 1; face([at + j * wide + i, at + j * wide + k2, at + (j + 1) * wide + k2, at + (j + 1) * wide + i], typeof key === 'function' ? key((i + 0.5) / nu, (j + 0.5) / nv) : key, typeof from === 'function' ? from((i + 0.5) / nu, (j + 0.5) / nv) : from); }
  smooth = false;
}
/** A smooth line through points. */
export function curve(pts, t) {
  const m = pts.length - 1, q = min(m - 1e-6, max(0, t * m)), i = floor(q), f = q - i, p = (k) => pts[min(m, max(0, k))];
  return p(i).map((_, a) => { const [A, B, G, E] = [p(i - 1)[a], p(i)[a], p(i + 1)[a], p(i + 2)[a]]; return B + 0.5 * f * (G - A + f * (2 * A - 5 * B + 4 * G - E + f * (3 * (B - G) + E - A))); });
}
/** A horn, leg or arm along points: thick(t) is its radius, flat makes it lower than wide. */
export function horn(pts, thick, key, { n = 14, m = 28, flat = 1, bumps = 0 } = {}) {
  const P = (t) => curve(pts, t), up = [0, 0, 1];
  sheet(n, m, (u, v) => { const o = P(v), d = unit(sub(P(min(1, v + 0.01)), P(max(0, v - 0.01)))), side = unit(cross(up, abs(d[2]) > 0.95 ? [1, 0, 0] : d)), top = cross(d, side), a = u * 2 * PI, r = max(0.002, thick(v)) * (1 + bumps * sin(v * m * 1.6)); return add3(o, add3(mul3(side, cos(a) * r), mul3(top, sin(a) * r * flat))); }, key, { closed: true, from: (u, v) => P(v) });
}
/** A shield that lies over a round body, lifted at its back edge. Angles from the top, body(x) gives [y radius, z radius, z of the middle]. x0 is ahead and x1 behind. */
export function scute(body, x0, x1, a0, a1, key, { lift = 0.2, thick = 0.12, point = 0.4, ridges = 3, keel = 0.1, taper = 0.25, n = 26, m = 16, ragged = 0.06 } = {}) {
  const s0 = between(0, 99);
  const at = (u, v, low) => {
    const c = u * 2 - 1, w = 1 - taper * (1 - v) ** 2 - taper * 0.8 * v ** 3, a = (a0 + a1) / 2 + ((a1 - a0) / 2) * c * w;
    const x = x0 + (x1 - x0) * (v * (1 - point * c * c) + point * 0.15 * c * c + ragged * v * noise3(u * 6 + s0, 0.5, s0)), [ry, rz, z] = body(x);
    const rim = max(0, 1 - max(abs(c) ** 8, v ** 10, (1 - v) ** 12)), h = lift * v ** 1.3 + (low ? -thick * 0.4 : thick * (0.35 + 0.65 * rim)) + (low ? 0 : keel * max(0, 1 - abs(c) * 5) * sin(v * PI * 0.9) + rim * 0.05 * cos(c * PI * ridges) + rim * 0.07 * clouds(x * 1.3 + s0, u * 5, s0, 4));
    return [x, sin(a) * (ry + h), z + cos(a) * (rz + h)];
  };
  const mid = (u, v) => { const p = at(u, v, false); return [p[0], p[1] * 0.3, body(p[0])[2] - 0.2]; };
  sheet(n, m, (u, v) => at(u, v, false), key, { from: mid });
  sheet(n, 1, (u, v) => at(u, 1, v > 0.5), key, { from: (u) => { const p = at(u, 0.8, false); return p; } });
  sheet(m, 1, (u, v) => at(0, u, v > 0.5), key, { from: (u) => at(0.2, u, false) }); sheet(m, 1, (u, v) => at(1, u, v > 0.5), key, { from: (u) => at(0.8, u, false) });
}
/** A ball that a function dents: fn(direction) gives how far out it is, and key its material. */
export function ball(nu, nv, fn, key, at = [0, 0, 0]) {
  const dir = (u, v) => { const a = u * 2 * PI, b = v * PI; return [sin(b) * cos(a), sin(b) * sin(a), cos(b)]; };
  sheet(nu, nv, (u, v) => { const d = dir(u, v); return add3(at, mul3(d, fn(d))); }, typeof key === 'function' ? (u, v) => key(dir(u, v)) : key, { closed: true, from: at });
}

// ---------- shared with the battlecruiser
export const prof = (w, zt, zs, zl, zb, top = 0.5, keel = 0.45) => [[-w * top, zt], [w * top, zt], [w, zs], [w, zl], [w * keel, zb], [-w * keel, zb], [-w, zl], [-w, zs]];
export function turret(f, s, { barrels = 3, key = 'gun', aim = 0, up = 0.05 } = {}) {
  const c = cos(aim), q = sin(aim), g = { ...f, u: add3(mul3(f.u, c), mul3(f.v, q)), v: add3(mul3(f.u, -q), mul3(f.v, c)) };
  block(f, disk(0.62 * s, 16), 0.12 * s, 'dark', 0.03 * s);
  const b = shift(g, 0, 0, 0.12 * s);
  block(b, [[-0.75, -0.42], [-0.35, -0.6], [0.4, -0.55], [0.68, -0.34], [0.68, 0.34], [0.4, 0.55], [-0.35, 0.6], [-0.75, 0.42]].map(([x, y]) => [x * s, y * s]), 0.34 * s, key, 0.07 * s, 0.84);
  block(shift(b, -0.18 * s, 0, 0.34 * s), rect(0.55 * s, 0.6 * s, 0.1 * s), 0.09 * s, 'red', 0.02 * s);
  block(shift(b, -0.7 * s, 0, 0.05), rect(0.3 * s, 0.6 * s, 0.05 * s), 0.24 * s, 'dark', 0.03 * s);
  for (let i = 0; i < barrels; i++) { const y = (i - (barrels - 1) / 2) * 0.27 * s, a = to(b, 0.5 * s, y, 0.19 * s), e = to(b, 2.05 * s, y, (0.19 + up * 1.5) * s); tube(a, e, [[0, 0.1 * s], [0.28, 0.1 * s], [0.3, 0.062 * s], [0.84, 0.052 * s], [0.85, 0.078 * s], [1, 0.074 * s]], 'gun', 10, 'pit'); }
}

// ---------- light and camera: the ones the battlecruiser has
/** `flat`: soft light from straight above, for what turns in the game. */
export function stage({ samples, flat = false }) {
  const scene = C.scene; scene.render.engine = 'CYCLES'; scene.cycles.samples = samples; scene.cycles.use_denoising = true; scene.cycles.max_bounces = 4;
  scene.view_settings.view_transform = 'AgX'; scene.view_settings.exposure = 0.35; try { scene.view_settings.look = 'AgX - Medium High Contrast'; } catch {}
  const w = scene.world ?? (scene.world = D.worlds.new('air')); w.use_nodes = true;
  const air = w.node_tree.nodes.get('Background'); air.inputs.get('Color').default_value = [0.55, 0.62, 0.8, 1]; air.inputs.get('Strength').default_value = 0.1;
  const sunny = (p, hex, energy, angle) => { const l = D.lights.new('sun', 'SUN'); l.energy = energy; l.angle = angle; l.color = linear(hex); const ob = D.objects.new('sun', l); aim(ob, p, [0, 0, 0]); ob.location = [0, 0, 0]; scene.collection.objects.link(ob); };
  if (flat) { air.inputs.get('Strength').default_value = 0.13; sunny([0.25, -0.4, 1], '#fff0de', 1.75, 0.5); } else {
  sunny([6, -9, 13], '#fff0de', 3.6, 0.06); sunny([-12, 14, 6], '#8fb4ff', 2.6, 0.1); sunny([14, 6, 3], '#ffd2b0', 0.8, 0.2);
  }
  const eye = D.objects.new('eye', D.cameras.new('eye')); eye.data.clip_end = 800; scene.collection.objects.link(eye); scene.camera = eye; scene.render.film_transparent = true;
  return eye;
}
export const aim = (ob, p, t) => { const d = unit(sub(t, p)); ob.location = p; ob.rotation_euler = [Math.acos(-d[2]), 0, Math.atan2(d[0], -d[1]) + PI]; };
export { PI, cos, sin, max, min, hypot, floor, round, abs, rnd, between, pick, V, sub, add3, mul3, cross, unit, lerp, frame, world, to, shift, block, rect, disk, tube, loft, spot, plate, flipY, both };
