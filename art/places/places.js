// The places on the star map, each a picture from straight above: the wreck, the station, the yard, the raiders' camp, the rocks and the Gate.
// Built of the Cinder's own plates: materials and helpers are the ones of the battlecruiser, and the wreck is that ship itself, broken in two.
// Sizes are in units of the game, x to the right and y down, around the middle of the place. No light in it is on: what can go out is a picture of its own.
// params: out, place, layer ('body' or a light of its own), scale (pixels for a unit), samples
const { out, place = 'gate', layer = 'body', scale = 16, samples = 48, seed: start = 21 } = params;
await ba.session.reset({ width: 64, height: 64, fps: 24 });
for (const ob of Array.from(D.objects)) D.objects.remove(ob);
const scene = C.scene;
const { PI, cos, sin, max, min, hypot, floor, round, abs } = Math;
let seed = start;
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
  const geo = N('ShaderNodeTexCoord'), p = N('ShaderNodeSeparateXYZ'), nn = N('ShaderNodeSeparateXYZ');
  J(geo.outputs.get('Object'), p.inputs[0]); J(geo.outputs.get('Normal'), nn.inputs[0]);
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
  const noise = (scale, detail, stretch) => { const v = N('ShaderNodeVectorMath', { operation: 'MULTIPLY' }), n = N('ShaderNodeTexNoise'); v.inputs[1].default_value = stretch; J(geo.outputs.get('Object'), v.inputs[0]); J(v.outputs[0], n.inputs.get('Vector')); n.inputs.get('Scale').default_value = scale; n.inputs.get('Detail').default_value = detail; n.inputs.get('Roughness').default_value = 0.7; return n.outputs[0]; };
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
armor('rust', '#4a2c20', { chip: 0.35, under: '#3a3b40', rough: 0.75, metal: 0.2 }); armor('ochre', '#8f6a2a', { chip: 0.45, under: '#4a2c20', rough: 0.6, metal: 0.15 }); armor('rustedge', '#6b4a38', { seams: 0, rough: 0.6, metal: 0.4, vary: 0.05 });
// Lights that are off: dark glass. `vein` and `lamp` get pictures of their own
const off = (key, hex, rough = 0.25) => { const mat = D.materials.new(key); mat.use_nodes = true; const s = mat.node_tree.nodes.get('Principled BSDF'); s.inputs.get('Base Color').default_value = [...linear(hex), 1]; s.inputs.get('Roughness').default_value = rough; reg(key, mat); };
for (const key of ['glowline', 'screen', 'screen2', 'window', 'white', 'drive', 'core', 'signal']) off(key, '#0c0d11');
off('vein', '#1c0d0c', 0.5); off('lamp', '#39424a', 0.3);
/** Stone, nearly black, with paler ridges and dust in the hollows. */
{ const mat = D.materials.new('stone'); mat.use_nodes = true; const { nodes, links } = mat.node_tree, skin = nodes.get('Principled BSDF');
  const at = nodes.new('ShaderNodeTexCoord'), wide = nodes.new('ShaderNodeTexNoise'), fine = nodes.new('ShaderNodeTexNoise'), ramp = nodes.new('ShaderNodeValToRGB'), bump = nodes.new('ShaderNodeBump'), sum = nodes.new('ShaderNodeMath'), half = nodes.new('ShaderNodeMath');
  for (const [n, s, d] of [[wide, 0.55, 8], [fine, 3.2, 10]]) { links.new(at.outputs.get('Object'), n.inputs.get('Vector')); n.inputs.get('Scale').default_value = s; n.inputs.get('Detail').default_value = d; n.inputs.get('Roughness').default_value = 0.68; }
  half.operation = 'MULTIPLY'; half.inputs[1].default_value = 0.5; links.new(fine.outputs[0], half.inputs[0]); sum.operation = 'MULTIPLY_ADD'; sum.inputs[1].default_value = 0.5; links.new(wide.outputs[0], sum.inputs[0]); links.new(half.outputs[0], sum.inputs[2]);
  links.new(sum.outputs[0], ramp.inputs[0]); const e = ramp.color_ramp.elements; e[0].position = 0.36; e[0].color = [...linear('#1d1e23'), 1]; e[1].position = 0.7; e[1].color = [...linear('#6a6b72'), 1];
  // Edges are paler and hollows darker, as if worn
  const geo = nodes.new('ShaderNodeNewGeometry'), worn = nodes.new('ShaderNodeMapRange'), scale = nodes.new('ShaderNodeVectorMath'); scale.operation = 'SCALE'; links.new(geo.outputs.get('Pointiness'), worn.inputs[0]); [0.4, 0.62, 0.45, 1.75].forEach((v, i) => { worn.inputs[i + 1].default_value = v; });
  links.new(ramp.outputs[0], scale.inputs[0]); // The light comes from all around, so slopes are made darker here, or it would look flat from above
  const nz = nodes.new('ShaderNodeSeparateXYZ'), slope = nodes.new('ShaderNodeMapRange'), all = nodes.new('ShaderNodeMath'); links.new(geo.outputs.get('Normal'), nz.inputs[0]); links.new(nz.outputs[2], slope.inputs[0]); [0.3, 1, 0.42, 1.45].forEach((v, i) => { slope.inputs[i + 1].default_value = v; }); all.operation = 'MULTIPLY'; links.new(worn.outputs[0], all.inputs[0]); links.new(slope.outputs[0], all.inputs[1]); links.new(all.outputs[0], scale.inputs.get('Scale')); links.new(scale.outputs[0], skin.inputs.get('Base Color')); skin.inputs.get('Roughness').default_value = 0.92; bump.inputs.get('Strength').default_value = 0.5; bump.inputs.get('Distance').default_value = 0.12; links.new(sum.outputs[0], bump.inputs.get('Height')); links.new(bump.outputs[0], skin.inputs.get('Normal')); reg('stone', mat); }
const edgeOf = { red: 'rededge', pit: 'pit', window: 'window', white: 'white', drive: 'drive', core: 'core', signal: 'signal', glowline: 'glowline', screen: 'screen', screen2: 'screen2', well: 'well', deck: 'deck3', deck2: 'deck', bonedim: 'bonedim' };

// ---------- one big mesh
let V = [], F = [], K = [], LID = new Set();
/** What is left of a ship: whether a place on it is still there. For the wreck. */
let isLeft = null, torn = null;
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
  if (isLeft && !isLeft(f.o, true)) return;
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
  if (isLeft && !(isLeft(a) && isLeft(b))) return;
  const u = unit(sub(b, a)), v = unit(cross(u, abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), w = cross(u, v), at = V.length;
  for (const [t, r] of rs) { const o = lerp(a, b, t); for (let i = 0; i < n; i++) { const q = (i / n) * 2 * PI; V.push(add3(o, add3(mul3(v, r * cos(q)), mul3(w, r * sin(q))))); } }
  const m = rs.length;
  for (let s = 0; s < m - 1; s++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; const same = abs(rs[s][0] - rs[s + 1][0]) < 1e-4; const o = lerp(a, b, (rs[s][0] + rs[s + 1][0]) / 2); face([at + s * n + i, at + s * n + j, at + (s + 1) * n + j, at + (s + 1) * n + i], key, same ? sub(o, mul3(u, rs[s + 1][1] < rs[s][1] ? 1 : -1)) : o); }
  const all = [...Array(n).keys()]; face(all.map((i) => at + i), key, add3(a, u)); face(all.map((i) => at + (m - 1) * n + i), end, sub(b, u));
}

/** A hull from cross sections: [x, [[y, z], ...]], all with the same number of corners. */
function loft(whole, keys, { cap = 'dark' } = {}) {
  const sections = isLeft ? torn(whole) : whole;
  if (sections.length < 2) return { sections: whole, n: whole[0][1].length, x0: whole[0][0], x1: whole.at(-1)[0] };
  const n = sections[0][1].length, at = V.length;
  const mid = sections.map(([x, p]) => [x, p.reduce((s, q) => s + q[0], 0) / n, p.reduce((s, q) => s + q[1], 0) / n]);
  for (const [x, p] of sections) for (const [y, z] of p) V.push([x, y, z]);
  for (let s = 0; s < sections.length - 1; s++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; face([at + s * n + k, at + s * n + j, at + (s + 1) * n + j, at + (s + 1) * n + k], typeof keys === 'string' ? keys : keys[k], lerp(mid[s], mid[s + 1], 0.5)); }
  const all = [...Array(n).keys()], L = sections.length - 1;
  face(all.map((k) => at + k), cap, mid[1]); face(all.map((k) => at + L * n + k), cap, mid[L - 1]);
  return { sections: whole, n, x0: whole[0][0], x1: whole.at(-1)[0] };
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

// ---------- parts of a place, in units of the game
const U = 0.42; // as in the battlecruiser, so that plates and seams are as large
const things = [];
/** Everything that `fn` builds, as one thing at a place: `turn` goes clockwise in the picture, `lean` and `roll` tip it over. */
function thing(name, fn, { x = 0, y = 0, z = 0, turn = 0, lean = 0, roll = 0, size = 1 } = {}) {
  V = []; F = []; K = [];
  fn();
  const m = D.meshes.new(name); m.from_pydata(V, [], F); for (const s of slots) m.materials.append(s);
  m.polygons.foreach_set('material_index', K); m.update();
  const ob = D.objects.new(name, m); ob.location = [x * U, -y * U, z * U]; ob.rotation_euler = [roll, lean, -turn]; ob.scale = [size, size, size];
  scene.collection.objects.link(ob); things.push(ob); return ob;
}
const flat = (z) => world(0, 0, z * U), P2 = ([x, y]) => [x * U, -y * U];
/** A plate of any outline, from z on, `h` high. */
const slab = (z, poly, h, key, inset = 0.05, top = 1) => block(flat(z), poly.map(P2), h * U, key, inset * U, top);
const box = (x, y, w, d, z, h, key, { turn = 0, cut = 0, inset = 0.05 } = {}) => slab(z, rect(w, d, cut).map(([a, b]) => [x + a * cos(turn) - b * sin(turn), y + a * sin(turn) + b * cos(turn)]), h, key, inset);
const disc = (x, y, r, z, h, key, { inset = 0.05, n = 24, turn = 0 } = {}) => slab(z, disk(r, n, turn).map(([a, b]) => [x + a, y + b]), h, key, inset);
const pipe = (a, b, rs, key, n = 10, end = key) => tube([a[0] * U, -a[1] * U, a[2] * U], [b[0] * U, -b[1] * U, b[2] * U], (typeof rs === 'number' ? [[0, rs], [1, rs]] : rs).map(([t, r]) => [t, r * U]), key, n, end);
const polar = (r, a) => [r * cos(a), r * sin(a)];
/** A piece of a ring around x, y: from angle to angle, and from radius to radius. */
function arc(r0, r1, a0, a1, z, h, key, { x = 0, y = 0, step = 0.09, inset = 0.05 } = {}) {
  const n = max(1, Math.ceil((a1 - a0) / step - 1e-6));
  for (let i = 0; i < n; i++) { const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n; slab(z, [polar(r0, p), polar(r1, p), polar(r1, q), polar(r0, q)].map(([a, b]) => [a + x, b + y]), h, key, n > 1 ? 0 : inset); }
}
/** One plate that follows a ring, with cut corners. */
function shell(r0, r1, a0, a1, z, h, key, { cut = 0.5, inset = 0.1, x = 0, y = 0 } = {}) {
  const c = min(cut, (r1 - r0) / 3), k = c / r1, m = (a0 + a1) / 2;
  slab(z, [polar(r0, a0 + k), polar(r0, a1 - k), polar(r0 + c, a1), polar(r1 - c, a1), polar(r1, a1 - k), polar(r1 / cos((a1 - a0) / 2 - k) * 0.5 + r1 * 0.5, m), polar(r1, a0 + k), polar(r1 - c, a0), polar(r0 + c, a0)].map(([a, b]) => [a + x, b + y]), h, key, inset);
}
/** Slats, bolts or a hatch on a plate, as wide as `s`. */
function detail(x, y, z, s, turn = 0) {
  const what = rnd(), c = cos(turn), q = sin(turn), at = (a, b) => [x + a * c - b * q, y + a * q + b * c];
  if (what < 0.36) for (let i = 0; i < 5; i++) { const [a, b] = at((i - 2) * s * 0.17, 0); box(a, b, s * 0.09, s * 0.62, z, 0.05, 'pit', { turn: turn + 0.35, inset: 0 }); }
  else if (what < 0.66) { box(x, y, s * 0.8, s * 0.6, z, 0.16, pick(['dark', 'hull', 'bare']), { turn, cut: s * 0.12 }); box(x, y, s * 0.4, s * 0.24, z + 0.16, 0.05, 'pit', { turn, inset: 0 }); }
  else for (let i = 0; i < 3; i++) { const [a, b] = at((i - 1) * s * 0.3, s * 0.2); box(a, b, s * 0.16, s * 0.12, z, 0.1, 'gun', { turn }); }
}
/** A truss from a to b: two rails, and struts between them. */
function truss(a, b, wide, z, key = 'gun', r = 0.28) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [-u[1], u[0]], at = (t, s) => [a[0] + u[0] * t + v[0] * s * wide / 2, a[1] + u[1] * t + v[1] * s * wide / 2, z];
  for (const s of [-1, 1]) pipe(at(0, s), at(l, s), r, key, 6);
  const n = max(1, round(l / wide)); for (let i = 0; i < n; i++) { pipe(at((i / n) * l, i % 2 ? 1 : -1), at(((i + 1) / n) * l, i % 2 ? -1 : 1), r * 0.6, key, 5); pipe(at((i / n) * l, -1), at((i / n) * l, 1), r * 0.6, key, 5); }
}
/** Where something has broken off: bent beams of all lengths and torn plate, along x from here on. */
function stump(x, y, wide, z, far, n = 7) {
  for (let i = 0; i < n; i++) { const b = y + ((i + 0.5) / n - 0.5) * wide + between(-0.2, 0.2), l = far * between(0.25, 1); pipe([x - 1, b, z + between(-0.6, 0.4)], [x + l, b + between(-0.8, 0.8), z + between(-1, 0.5)], [[0, 0.22], [0.8, 0.18], [1, 0.05]], pick(['gun', 'dark', 'rust']), 5); }
  for (let i = 0; i < n / 2; i++) { const b = y + between(-0.4, 0.4) * wide, l = far * between(0.3, 0.7), w = wide * between(0.1, 0.2); slab(z - 0.8, [[x - 1, b - w], [x + l * 0.7, b - w * 0.8], [x + l, b - w * 0.1], [x + l * 0.55, b + w * 0.3], [x + l * 0.8, b + w], [x - 1, b + w]], 0.25, pick(['dark', 'hull', 'rust']), 0.04); }
}
/** Bits that have come off and drift along, between two distances from x, y: torn plate, beams, and whole pieces now and then. */
function bits(n, x, y, r0, r1, a0 = 0, a1 = 2 * PI) {
  for (let i = 0; i < n; i++) { const a = between(a0, a1), r = between(r0, r1), s = between(0.35, 1) ** 1.6 * 1.7, what = rnd();
    thing('bit', () => {
      if (what < 0.3) { pipe([-s * 1.6, 0, 0], [s * 1.6, between(-0.3, 0.3), 0.2], [[0, 0.12], [0.7, 0.14], [1, 0.05]], pick(['gun', 'rust', 'bare']), 6); if (what < 0.12) pipe([s * 0.2, 0, 0], [s * 0.7, s, 0], 0.1, 'gun', 5); return; }
      const c = floor(between(5, 8)), flat2 = between(0.45, 0.9), p = [...Array(c).keys()].map((k) => { const q = ((k + between(-0.25, 0.25)) / c) * 2 * PI, f = s * between(0.6, 1.15); return [f * cos(q), f * sin(q) * flat2]; });
      slab(0, p, 0.22, pick(['hull', 'dark', 'dark', 'bare', 'red']), 0.05); if (s > 1) box(0, 0, s * 0.7, s * 0.4, 0.22, 0.15, 'dark', { inset: 0.03 });
    }, { x: x + r * cos(a), y: y + r * sin(a), z: between(-2, 1), turn: between(0, 6), lean: between(-0.7, 0.7), roll: between(-0.7, 0.7) }); }
}

/** The Cinder itself, as art/cruiser.js has it. `isLeft` says how much of it. */
function cinder() {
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

}

// ---------- the places
/** How far each picture goes from the middle, in units: half its width and half its height. */
const HALF = { gate: [74, 74], station: [34, 34], yard: [33, 30], wreck: [48, 30], raider: [22, 20], rocks: [48, 38], arm: [15, 5] };
const DEG = PI / 180;
const paint = (o) => (rnd() < o ? 'red' : pick(['hull', 'hull', 'hull', 'dark', 'bare']));

/** Where a core belongs: round, with an empty well and three claws around it. */
function cradle() {
  disc(0, 0, 9.6, -2, 3.2, 'dark', { n: 12, inset: 0.4, turn: PI / 12 });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * 2 * PI + PI / 6; shell(6.6, 9.2, a - 0.46, a + 0.46, 1.2, 0.9, k % 3 === 1 ? 'bone' : 'red', { cut: 0.6, inset: 0.16 }); }
  disc(0, 0, 6.3, 1.2, 0.5, 'gun', { n: 32, inset: 0.15 }); arc(5.1, 5.7, 0, 2 * PI, 1.7, 0.1, 'vein', { step: PI / 18, inset: 0 });
  disc(0, 0, 4.9, 1.7, 0.02, 'well', { n: 32, inset: 0 }); arc(4.5, 5, 0, 2 * PI, 1.7, 0.7, 'bare', { step: PI / 18, inset: 0 });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * 2 * PI; pipe([...polar(3, a), 1.75], [...polar(4.6, a), 1.75], 0.16, 'dark', 5); } disc(0, 0, 1.5, 1.72, 0.1, 'dark', { n: 6 }); disc(0, 0, 0.8, 1.82, 0.1, 'gun', { n: 6 });
  for (let k = 0; k < 3; k++) { const a = (k / 3) * 2 * PI - PI / 2, c = cos(a), q = sin(a), at = (r, w) => [r * c - w * q, r * q + w * c]; slab(2, [at(9.8, -1.8), at(9.8, 1.8), at(6, 1.2), at(3.6, 0.35), at(3.6, -0.35), at(6, -1.2)], 1.1, 'hull', 0.25); slab(3.1, [at(9, -1), at(9, 1), at(6.6, 0.6), at(6.6, -0.6)], 0.2, 'red', 0.1); pipe([...at(8.4, -2.3), 2], [...at(5.6, -1.2), 2.6], 0.3, 'bare', 8); pipe([...at(8.4, 2.3), 2], [...at(5.6, 1.2), 2.6], 0.3, 'bare', 8); }
}

const make = {
  /** A broken ring with three empty sockets, 60 from the middle. Conduits run from socket to socket, for the picture of light. */
  gate() {
    const R = 60, N = 36, sockets = [-90, 30, 150], step = 360 / N;
    const near = (d) => Math.min(...sockets.map((s) => abs(((d - s + 540) % 360) - 180)));
    const gone = new Set([5, 6, 23, 24, 25]), bare = new Set([4, 7, 8, 22, 26, 13, 31]); // what is missing, and what has lost its plates
    for (let i = 0; i < N; i++) {
      const mid = (i + 0.5) * step, far = near(mid);
      if (gone.has(i)) continue;
      const isBare = bare.has(i), h = step / 2 * DEG, side = R;
      thing(`ring-${i}`, () => {
        // Along the ring is x here: every segment is built the same way and then put in its place
        const at = (r, a) => [r * sin(a), side - r * cos(a)], poly = (r0, r1, a0, a1, c = 0) => { const k = c / r1; return c ? [at(r0, a0 + k), at(r0, a1 - k), at(r0 + c, a1), at(r1 - c, a1), at(r1, a1 - k), at(r1, a0 + k), at(r1 - c, a0), at(r0 + c, a0)] : [at(r0, a0), at(r0, a1), at(r1, a1), at(r1, a0)]; };
        const S = (z, r0, r1, a0, a1, height, key, c = 0, inset = 0.1) => slab(z, poly(r0, r1, a0, a1, c), height, key, inset);
        if (isBare) {
          for (const r of [55.4, 58, 62, 64.6]) S(-1, r - 0.3, r + 0.3, -h, h, 0.8, 'gun', 0, 0.05);
          for (let k = 0; k < 5; k++) { const a = (-0.8 + k * 0.4) * h; S(-1.2, 55, 65, a - 0.004, a + 0.004, 1.5, pick(['dark', 'rust', 'gun']), 0, 0.04); }
          S(-1.6, 56, 64, -h, h * between(0.1, 0.8), 0.5, 'dark'); if (rnd() < 0.7) S(0.4, 61.6, 65.6, -h * 0.9, h * between(-0.1, 0.5), 0.5, paint(0.4), 0.6);
          S(-0.4, 59.3, 60.7, -h, h, 0.5, 'pit', 0, 0); S(0.1, 59.6, 60.4, -h, h, 0.12, 'vein', 0, 0);
          return;
        }
        S(-2, 54.4, 65.8, -h, h, 2.4, 'dark', 0, 0.3);
        // The groove in the middle, with the conduit
        S(0.4, 59, 61, -h, h, 0.1, 'pit', 0, 0); S(0.5, 59.55, 60.45, -h * 0.94, h * 0.94, 0.12, 'vein', 0, 0);
        const isRed = far < 25 || i % 7 === 3, outer = isRed && rnd() < 0.86 ? 'red' : pick(['hull', 'hull', 'bare']), g = 0.004;
        const cutAt = between(-0.25, 0.25) * h;
        for (const [a0, a1] of [[-h + g, cutAt - g / 2], [cutAt + g / 2, h - g]]) { const hh = between(0.9, 1.3); if (rnd() < 0.93) { S(0.4, 61.3, 65.6, a0, a1, hh, outer, 0.7, 0.14); const [x, y] = at(63.4, (a0 + a1) / 2); if (rnd() < 0.75) detail(x, y, 0.4 + hh, 2.2, (a0 + a1) / 2); } }
        const low = pick(tone3); if (rnd() < 0.92) { S(0.4, 54.6, 58.7, -h + g, h - g, 0.8, low, 0.8, 0.14); for (const q of [-0.5, 0.5]) { const [x, y] = at(56.6, q * h); if (rnd() < 0.7) detail(x, y, 1.2, 2.2, q * h); } }
        // Outside: a rail, and every third one a buttress. Inside: teeth that point to the middle
        S(-1, 66, 66.6, -h, h, 0.7, 'gun', 0, 0.05);
        if (i % 3 === 1) { slab(-1, [at(65, -0.6 * h), at(68.6, -0.36 * h), at(69.4, 0), at(68.6, 0.36 * h), at(65, 0.6 * h)], 2.6, 'hull', 0.3); slab(1.6, [at(65.6, -0.3 * h), at(68, -0.16 * h), at(68, 0.16 * h), at(65.6, 0.3 * h)], 0.3, 'red', 0.1); }
        slab(-0.6, [at(55, -0.3 * h), at(55, 0.3 * h), at(52.6, 0.12 * h), at(52.6, -0.12 * h)], 1.4, i % 2 ? 'gun' : 'bare', 0.12);
        // Clamps over the joints
        S(0.4, 54, 66.2, -h - 0.007, -h + 0.007, 1.0, 'gun', 0, 0.1);
        if (far < 16) for (let k = 0; k < 4; k++) { const a = (-0.62 + k * 0.4) * h; slab(1.75, [at(61.8, a), at(61.8, a + 0.012), at(65, a + 0.026), at(65, a + 0.014)], 0.12, 'bone', 0.03); }
      }, { x: R * cos(mid * DEG), y: R * sin(mid * DEG), turn: (mid + 90) * DEG });
    }
    // The ends where it is broken: beams that stick out into the gap
    for (const [d, s] of [[5 * step, 1], [7 * step, -1], [23 * step, 1], [26 * step, -1]]) thing('end', () => stump(0, 0, 9, -0.5, 6.5, 9), { x: R * cos(d * DEG), y: R * sin(d * DEG), turn: (d + 90 + (s < 0 ? 180 : 0)) * DEG });
    // A piece that still drifts in the larger gap
    thing('lost', () => { slab(-1, [[-5, -4.4], [3, -5], [5.4, -1], [3.4, 1], [4.6, 4.2], [-3.6, 4.8], [-5.6, 1]], 2, 'dark', 0.3); slab(1, [[-4.4, -4], [2.6, -4.4], [4.2, -1.2], [-4.6, -0.8]], 0.9, 'red', 0.15); slab(1, [[-4.4, 1.2], [2.6, 1], [3.4, 3.6], [-3.2, 4.2]], 0.7, 'hull', 0.15); slab(1, [[-5, -0.5], [4, -0.8], [3.2, 0.6], [-5, 0.8]], 0.12, 'vein', 0); detail(-1, -2.6, 1.9, 2.2); stump(4, 0, 7, 0, 4, 5); }, { x: 63.5 * cos(245 * DEG), y: 63.5 * sin(245 * DEG), z: -3, turn: 2.95, lean: 0.25, roll: 0.2 });
    bits(12, 0, 0, 54, 68, 232 * DEG, 258 * DEG); bits(8, 0, 0, 55, 69, 52 * DEG, 68 * DEG); bits(8, 0, 0, 40, 70);
    // The sockets: round, with an empty well and three claws around it
    for (const s of sockets) thing('socket', () => {
      cradle();
      // Shoulders where the ring comes in
      for (const w of [-1, 1]) { slab(-1.5, [[w * 8.4, -5.6], [w * 13, -4.6], [w * 13, 4.6], [w * 8.4, 5.6]], 3.4, 'hull', 0.4); slab(1.9, [[w * 9.8, -4.2], [w * 12.2, -3.7], [w * 12.2, -1.2], [w * 9.8, -1.2]], 0.4, 'red', 0.12); slab(1.9, [[w * 9.8, 4.2], [w * 12.2, 3.7], [w * 12.2, 1.2], [w * 9.8, 1.2]], 0.4, 'dark', 0.12); slab(1.9, [[w * 9.2, -0.45], [w * 13, -0.45], [w * 13, 0.45], [w * 9.2, 0.45]], 0.1, 'vein', 0); }
    }, { x: R * cos(s * DEG), y: R * sin(s * DEG), z: 0.4, turn: (s + 90) * DEG });
  },
  /** The Cinder's sister, broken in two. The core is between the halves. */
  wreck() {
    let other = 7; const dice = () => { other = (other * 16807) % 2147483647; return other / 2147483647; };
    const jag = (y) => 0.9 * sin(y * 2.3 + 1) + 0.6 * sin(y * 5.1);
    const half = (name, cut, side, at) => thing(name, () => {
      isLeft = (o, isPlate) => (o[0] - cut - jag(o[1])) * side > 0 && !(isPlate && dice() < 0.1);
      torn = (whole) => {
        const mix = (i) => { const [a, b] = [whole[i], whole[i + 1]], t = (cut - a[0]) / (b[0] - a[0]); return [cut, a[1].map((p, k) => lerp(p, b[1][k], t))]; };
        const i = whole.findIndex(([x], k) => k < whole.length - 1 && x < cut && whole[k + 1][0] >= cut), kept = whole.filter(([x]) => (x - cut) * side > 0);
        return i < 0 ? kept : side > 0 ? [mix(i), ...kept] : [...kept, mix(i)];
      };
      cinder(); isLeft = null;
      // Inside: decks, ribs and pipes, that reach further out than the plates
      const X = (d) => cut - side * d;
      for (const [z, far, w, key] of [[-1.1, 3.2, 2.4, 'deck2'], [-0.35, 2.3, 2.5, 'deck'], [0.45, 1.4, 2.2, 'deck3']]) for (let i = 0; i < 9; i++) { const y = (i - 4) * w * 0.235, l = far * between(0.45, 1); block(world((X(l) + X(-1)) / 2, y, z), rect(l + 1, w * between(0.18, 0.225)), 0.08, dice() < 0.2 ? 'rust' : key, 0.01); }
      for (let i = 0; i < 4; i++) { const x = X(0.35 + i * 0.7), w = 2.75 - i * 0.24; tube([x, -w * between(0.7, 1), 0.55 - i * 0.2], [x, w * between(0.7, 1), 0.55 - i * 0.2], [[0, 0.1], [1, 0.1]], 'gun', 5); }
      for (let i = 0; i < 16; i++) { const y = between(-2.6, 2.6), z = between(-0.9, 1.1); tube([X(-0.8), y, z], [X(between(0.8, 3.8)), y + between(-0.35, 0.35), z + between(-0.4, 0.3)], [[0, 0.07], [0.8, 0.055], [1, 0.015]], pick(['gun', 'dark', 'rust', 'cable']), 5); }
      // Holes that somebody shot in it
      for (const [x, y, r] of side < 0 ? [[-6.4, 1.1, 0.85], [-12.2, -0.9, 0.6], [-3.6, -3.2, 0.7]] : [[3.4, 0.5, 0.6], [9.6, -1.55, 0.5], [13.2, 1.3, 0.42]]) {
        const n = 11, P = (k, q) => { const a = (k / n) * 2 * PI, f = 0.8 + 0.35 * abs(sin(k * 7.3 + x)); return [cos(a) * r * f * q, sin(a) * r * f * q]; }, f = world(x, y, 2.75);
        block(f, [...Array(n).keys()].map((k) => P(k, 1)), 0.03, 'well', 0); for (let k = 0; k < n; k++) block(world(x, y, 2.76), [P(k, 0.94), P(k + 0.5, 1.4), P(k + 1, 0.94)], 0.08, k % 3 ? 'dark' : 'rust', 0.02);
      }
    }, at);
    half('aft', -1, -1, { x: -6.5, y: 1, turn: 0.3, roll: 0.12, size: 0.8 });
    half('bow', 1.4, 1, { x: 6.5, y: 4.5, turn: -0.36, roll: -0.22, size: 0.8 });
    bits(26, 0, 0, 7, 20); bits(10, 0, 4, 18, 36, 0.3, 2.9);
  },

  /** Where ships once got their cores: a hub with an empty cradle, and three magazines around it. One has broken off. */
  station() {
    const magazine = () => {
      disc(0, 0, 8, -2, 3, 'dark', { n: 12, inset: 0.4 }); for (let k = 0; k < 6; k++) { const a = (k / 6) * 2 * PI; shell(6.2, 7.8, a - 0.48, a + 0.48, 1, 0.8, [paint(0.3), 'red', 'hull'][k % 3], { cut: 0.4 }); }
      for (let k = 0; k < 6; k++) { const [x, y] = polar(4.1, (k / 6) * 2 * PI + PI / 6); disc(x, y, 1.75, 1, 0.5, 'bare', { n: 18, inset: 0.15 }); disc(x, y, 1.3, 1.5, 0.02, 'well', { n: 18, inset: 0 }); disc(x, y, 0.45, 1.52, 0.06, 'dark', { n: 6, inset: 0 }); }
      disc(0, 0, 1.9, 1, 1, 'hull', { n: 6, inset: 0.2 }); disc(0, 0, 1.1, 2, 0.2, 'red', { n: 6, inset: 0.1 });
    };
    // Along x: a corridor from the hub out to a magazine
    const arm = (l) => { slab(-1.6, [[9, -3], [l, -2.3], [l, 2.3], [9, 3]], 2.2, 'dark', 0.3); for (let x = 11; x < l - 1; x += 2.6) { const e = min(x + 2.4, l); for (const s of [-1, 1]) slab(0.6, [[x, s * 0.7], [e, s * 0.7], [e, s * 2.2], [x, s * 2.5]], between(0.5, 0.9), paint(0.35), 0.12); box((x + e) / 2, 0, e - x - 0.4, 0.9, 0.6, 0.3, 'gun'); } for (const s of [-1, 1]) pipe([9, s * 3.1, 0], [l, s * 2.6, 0], 0.25, 'gun', 7); };
    const spots = [-90, 30, 150];
    thing('hub', () => {
      disc(0, 0, 13.4, -3, 4, 'dark', { n: 12, inset: 0.6, turn: PI / 12 });
      for (let k = 0; k < 12; k++) { const a = (k / 12) * 2 * PI + PI / 12, isGone = k === 4; if (!isGone) { shell(10.2, 13, a - 0.245, a + 0.245, 1, between(0.8, 1.2), k % 4 === 0 ? 'bone' : k % 2 ? 'hull' : 'red', { cut: 0.6 }); const [x, y] = polar(11.6, a); detail(x, y, 2.1, 1.9, a + PI / 2); } else for (let i = 0; i < 4; i++) arc(10.4 + i * 0.8, 10.7 + i * 0.8, a - 0.25, a + 0.25, 1, 0.3, 'gun'); }
    });
    thing('cradle', cradle, { z: 1.6 });
    spots.forEach((s, i) => { const turn = s * DEG, [x, y] = polar(23, turn), isLost = i === 0;
      thing('arm', () => { arm(isLost ? 15.4 : 17.5); if (isLost) stump(15.4, 0, 4.6, 0, 4.5, 8); }, { turn });
      if (!isLost) thing('magazine', magazine, { x, y, turn }); });
    thing('lost', magazine, { x: 5.5, y: -24.5, z: -3, turn: 0.6, lean: 0.22, roll: -0.18 });
    // What is left of the ring around it, where ships used to lie
    for (let k = 0; k < 13; k++) { const d = 40 + k * 7.9; if (d > 142) break; thing('ring', () => { const at = (r, a) => [r * sin(a), 28 - r * cos(a)], h = 3.9 * DEG, q = h - 0.003; if (k === 5) { for (const r of [26.4, 28, 29.6]) slab(-1, [at(r, -h), at(r, h), at(r + 0.3, h), at(r + 0.3, -h)], 0.5, 'gun', 0.04); for (const a of [-0.6, 0, 0.6]) slab(-1, [at(26.2, a * h), at(26.2, a * h + 0.012), at(30, a * h + 0.012), at(30, a * h)], 0.6, 'rust', 0.04); return; } slab(-1.4, [at(26, -h), at(26, h), at(30.2, h), at(30.2, -h)], 1.5, 'dark', 0.15); slab(0.1, [at(26.5, -q), at(26.5, q), at(29.7, q), at(29.7, -q)], 0.6, paint(0.4), 0.15); const [x, y] = at(28.1, 0); if (rnd() < 0.7) detail(x, y, 0.7, 2); if (k % 3 === 1) slab(-1, [at(30, -0.3 * h), at(30, 0.3 * h), at(32.4, 0.16 * h), at(32.4, -0.16 * h)], 1.4, 'bare', 0.15); }, { x: 28 * cos(d * DEG), y: 28 * sin(d * DEG), turn: (d + 90) * DEG }); }
    for (const [d, s] of [[205, 1], [-22, -1]]) thing('left', () => { slab(-1.4, [[-5, -2], [2, -2.1], [3.4, 0], [1.6, 2.1], [-5, 2]], 1.5, 'dark', 0.15); slab(0.1, [[-4.7, -1.6], [1.2, -1.6], [2, 0.6], [-4.7, 1.6]], 0.6, 'red', 0.15); stump(2, 0, 4, -0.5, 4, 6); }, { x: 28 * cos(d * DEG), y: 28 * sin(d * DEG), turn: (d + (s > 0 ? 90 : -90)) * DEG });
    bits(16, 0, -20, 4, 12, PI, 2 * PI); bits(5, 0, 0, 16, 32);
  },

  /** A dock like a horseshoe, open to the right, that still works. Its arms are a picture of their own, so that they can move. */
  yard() {
    // One long side, from the closed end to the open one. `s` is up or down
    const side = (s) => {
      const Y = (y) => s * y, B = (x0, x1, y0, y1, z, h, key, cut = 0, inset = 0.12) => box((x0 + x1) / 2, Y((y0 + y1) / 2), x1 - x0, y1 - y0, z, h, key, { cut, inset });
      B(-29, 27, 17, 25, -2.4, 3, 'dark', 1, 0.4); slab(-2.4, [[27, Y(17.6)], [31, Y(20)], [31, Y(23)], [27, Y(25)]], 2.4, 'hull', 0.4); slab(0, [[27.4, Y(19)], [30, Y(20.4)], [30, Y(22.6)], [27.4, Y(23.6)]], 0.5, 'red', 0.15);
      for (let x = -19; x < 26; x += 5) { const isGone = s > 0 && x > 5 && x < 11; if (isGone) { truss([x, Y(22.2)], [x + 5, Y(22.2)], 3.6, 0.8); continue; } const cutAt = x + between(1.8, 3.2), key = x < -11 || (x > 1 && x < 8) || x > 19 ? 'red' : pick(['hull', 'hull', 'dark']); B(x + 0.1, cutAt, 20.4, 24.6, 0.6, between(0.7, 1.1), key, 0.5); B(cutAt + 0.15, x + 4.9, 20.4, 24.6, 0.6, between(0.7, 1.1), rnd() < 0.85 ? key : 'bare', 0.5); detail(cutAt - 1.2, Y(22.5), 1.65, 1.8); detail(x + 3.9, Y(22.5), 1.65, 1.7); }
      // The rail that the arms run on, and the marks along the edge
      B(-20, 26, 18.7, 19.9, 0.6, 0.25, 'pit', 0, 0); for (const y of [18.8, 19.6]) B(-20, 26, y, y + 0.22, 0.85, 0.25, 'bare', 0, 0.03);
      B(-20, 26, 17.1, 18.4, 0.6, 0.3, 'dark', 0, 0.05); for (let x = -19.5; x < 25; x += 2) slab(0.9, [[x, Y(17.2)], [x + 0.9, Y(17.2)], [x + 1.5, Y(18.3)], [x + 0.6, Y(18.3)]], 0.08, 'bone', 0.02);
      for (let x = -17; x < 27; x += 6) box(x, Y(16.8), 1.1, 0.4, 0.2, 0.6, 'lamp', { inset: 0.03 });
      // Fenders, and tanks on the outside
      for (let x = -14; x < 26; x += 9) { pipe([x, Y(17), -0.6], [x, Y(15.4), -0.6], [[0, 0.5], [0.7, 0.5], [1, 0.8]], 'gun', 8); box(x, Y(15.2), 2.6, 0.7, -1.2, 1.2, 'bare', { cut: 0.2 }); }
      for (let i = 0; i < 4; i++) { const x = -13 + i * 5.6; if (s < 0 || i !== 2) pipe([x, Y(26.1), -0.8], [x + 4.6, Y(26.1), -0.8], [[0, 0.5], [0.08, 1.15], [0.92, 1.15], [1, 0.5]], i === 1 ? 'red' : 'bare', 12); }
    };
    thing('up', () => side(-1)); thing('down', () => side(1));
    thing('end', () => {
      slab(-2.2, [[-31, -19], [-25, -25.4], [-19.5, -25.4], [-19.5, 25.4], [-25, 25.4], [-31, 19]], 3.2, 'dark', 0.5);
      for (const s of [-1, 1]) { slab(1, [[-29.8, s * 18.5], [-25, s * 24.2], [-20.4, s * 24.2], [-20.4, s * 17.4], [-29.8, s * 17.4]], 1.1, 'red', 0.2); detail(-24.6, s * 20.4, 2.1, 3); box(-25.2, s * 13.2, 9.2, 7.2, 1, 0.9, 'hull', { cut: 0.8, inset: 0.15 }); for (let i = 0; i < 6; i++) box(-28 + i * 1.1, s * 13.2, 0.5, 4.6, 1.9, 0.06, 'pit', { inset: 0 }); box(-25.2, s * 8.3, 9.2, 2, 1, 0.7, 'bare', { cut: 0.4 }); }
      // Its heart: a round house with the sign for help, in lamps
      disc(-24.6, 0, 6.6, 0.6, 1.8, 'hull', { n: 12, inset: 0.4, turn: PI / 12 }); for (let k = 0; k < 6; k++) { const a = (k / 6) * 2 * PI; shell(4.9, 6.1, a - 0.46, a + 0.46, 2.4, 0.4, k % 3 ? 'red' : 'bone', { x: -24.6, y: 0, cut: 0.3 }); } disc(-24.6, 0, 4.5, 2.4, 0.2, 'dark', { n: 24, inset: 0.1 });
      box(-24.6, 0, 6, 2, 2.6, 0.2, 'gun'); box(-24.6, 0, 2, 6, 2.6, 0.2, 'gun'); slab(2.8, [[-27.2, -0.6], [-25.2, -0.6], [-25.2, -2.6], [-24, -2.6], [-24, -0.6], [-22, -0.6], [-22, 0.6], [-24, 0.6], [-24, 2.6], [-25.2, 2.6], [-25.2, 0.6], [-27.2, 0.6]], 0.06, 'lamp', 0);
      box(-19.2, 0, 0.6, 30, -1.4, 1.4, 'gun'); for (let y = -13; y < 15; y += 5.2) { box(-18.6, y, 1.4, 2.2, -1.2, 1.3, 'bare', { cut: 0.3 }); }
      for (const y of [-5.5, 5.5]) pipe([-19.4, y, 0.3], [-19.4, y * 2.6, 0.3], 0.35, 'cable', 8);
    });
    thing('mast', () => { truss([26, -26.5], [32, -28.5], 1.4, 0, 'gun', 0.16); });
    bits(4, 6, 24, 3, 6, 0.4, 2.4);
  },
  /** One arm of the yard, that reaches to the right. It turns around the middle of the picture, at its shoulder. */
  arm() {
    thing('arm', () => {
      box(0, 0, 3.4, 3.2, 0, 0.8, 'dark', { cut: 0.6 }); disc(0, 0, 1.45, 0.8, 0.7, 'hull', { n: 16, inset: 0.15 }); disc(0, 0, 0.7, 1.5, 0.3, 'red', { n: 8 });
      slab(0.9, [[1, -0.75], [6.4, -0.5], [6.4, 0.5], [1, 0.75]], 0.6, 'bone', 0.1); slab(1.5, [[1.8, -0.3], [5.6, -0.2], [5.6, 0.2], [1.8, 0.3]], 0.06, 'pit', 0); pipe([0.8, 0.95, 0.9], [4.2, 0.7, 1], [[0, 0.26], [0.55, 0.26], [0.56, 0.15], [1, 0.15]], 'edge', 8);
      disc(7, 0, 1, 0.7, 1, 'hull', { n: 14, inset: 0.12 }); disc(7, 0, 0.45, 1.7, 0.15, 'red', { n: 8 });
      slab(0.8, [[7.6, -0.5], [11.4, -0.32], [11.4, 0.32], [7.6, 0.5]], 0.5, 'bone', 0.1); pipe([7.4, -0.7, 0.8], [10.6, -0.5, 0.9], 0.13, 'cable', 6);
      disc(11.8, 0, 0.62, 0.7, 0.8, 'dark', { n: 12 }); for (const s of [-1, 1]) slab(0.8, [[11.9, s * 0.35], [13, s * 1.15], [14.4, s * 0.75], [13.9, s * 0.4], [13, s * 0.62], [12.2, s * 0.05]], 0.4, 'bare', 0.08);
      box(11.8, 0, 0.5, 0.5, 1.5, 0.12, 'lamp', { inset: 0 });
    });
  },

  /** Where raiders keep what they took: boxes that don't match, tied around a cage. */
  raider() {
    const crate = (l, w, key, ribs = 'rustedge') => { box(0, 0, l, w, -1.6, 3, 'dark', { cut: 0.4, inset: 0.2 }); const n = round(l / 1.5); for (let i = 0; i < n; i++) { const x = -l / 2 + (i + 0.5) * (l / n); box(x, 0, (l / n) * 0.66, w - 0.8, 1.4, 0.3, rnd() < 0.12 ? 'rust' : key, { inset: 0.08 }); } for (const s of [-1, 1]) box(0, s * (w / 2 - 0.2), l, 0.45, 1.4, 0.45, ribs, { inset: 0.08 }); for (const s of [-1, 1]) box(s * (l / 2 - 0.25), 0, 0.5, w, 1.4, 0.5, ribs, { inset: 0.08 }); };
    /** Something pointed, welded to a box: a beam from inside it, with its tip outside. */
    const spike = (x, y, a, l, key) => { const [p, q] = polar(l, a), c = [-sin(a), cos(a)]; slab(-0.4, [[x + c[0] * 0.75, y + c[1] * 0.75], [x + p * 0.55 + c[0] * 0.6, y + q * 0.55 + c[1] * 0.6], [x + p, y + q], [x + p * 0.5 - c[0] * 0.35, y + q * 0.5 - c[1] * 0.35], [x - c[0] * 0.75, y - c[1] * 0.75]], 0.6, key, 0.14); };
    thing('raft', () => { truss([-14, 7.5], [13, -9.5], 2.4, -2.4, 'rust', 0.3); truss([-12, -9], [13.5, 9.5], 2.4, -2.8, 'gun', 0.28); truss([-9, 9.5], [9, 9], 1.8, -2.6, 'gun', 0.24); truss([-7, -8.5], [9, -9.5], 1.8, -2.6, 'rust', 0.24); });
    thing('one', () => { crate(12.6, 6.4, 'ochre'); spike(-5, 1.4, 2.9, 5.2, 'bare'); spike(-5, -1.6, 3.5, 3.8, 'gun'); }, { x: -9, y: -6, turn: -0.42 });
    thing('two', () => { crate(10.6, 6, 'rust'); slab(1.95, [[-2.2, -2.4], [3.4, -2.1], [2.8, 1.6], [0.4, 2.3], [-1.5, 1.7]], 0.3, 'red', 0.1); spike(4.4, -1, -0.15, 5, 'bare'); spike(4.4, 1.7, 0.35, 3.6, 'gun'); }, { x: 8.6, y: 6.2, turn: 0.5 });
    thing('three', () => { crate(8.4, 5.4, 'hull'); spike(-3.4, -1, 3.4, 4.8, 'bare'); }, { x: 8.2, y: -7, turn: 0.95 });
    thing('four', () => { spike(-2, 2.4, 2.3, 5.4, 'bare'); disc(0, 0, 4, -1.6, 3, 'rust', { n: 14, inset: 0.4 }); for (let k = 0; k < 5; k++) { const a = (k / 5) * 2 * PI; shell(1.7, 3.6, a - 0.58, a + 0.58, 1.4, 0.3, k === 3 ? 'bare' : 'ochre', { cut: 0.4 }); } disc(0, 0, 1.3, 1.4, 0.6, 'dark', { n: 8, inset: 0.15 }); disc(0, 0, 0.6, 2, 0.2, 'rustedge', { n: 6 }); }, { x: -7.4, y: 6.8 });
    thing('five', () => { box(0, 0, 4.2, 3.4, -1.8, 2.8, 'dark', { cut: 0.3 }); box(0, 0, 3.3, 2.5, 1, 0.3, 'ochre', { cut: 0.4 }); detail(0, 0, 1.3, 1.8); }, { x: 1.2, y: 9.2, turn: 0.16 });
    thing('six', () => { box(0, 0, 4.6, 3, -1.8, 2.4, 'rust', { cut: 0.3 }); for (let i = 0; i < 3; i++) pipe([-1.5 + i * 1.5, -1.2, 0.9], [-1.5 + i * 1.5, 1.2, 0.9], [[0, 0.3], [0.1, 0.55], [0.9, 0.55], [1, 0.3]], i === 1 ? 'red' : 'bare', 10); }, { x: 0.8, y: -9.6, turn: -0.12 });
    // The cage: open on top, with a floor of grating
    thing('cage', () => { disc(0, 0, 5, -2, 1, 'dark', { n: 8 }); disc(0, 0, 3.7, -1, 0.05, 'well', { n: 16, inset: 0 }); for (let i = -3; i <= 3; i++) box(0, i, 7 - abs(i) * 0.7, 0.22, -0.9, 0.2, 'rust'); arc(4.1, 5.2, 0, 2 * PI, -1, 1.4, 'rustedge', { step: PI / 8 }); for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * PI + 0.2, [x, y] = polar(4.7, a), [p, q] = polar(2.9, a + 0.1); pipe([x, y, 0], [p, q, 2.4], [[0, 0.34], [0.7, 0.26], [1, 0.05]], k % 3 ? 'gun' : 'bare', 6); } });
    // Ropes from box to box, and something pointed on every side
    for (const [a, b] of [[[-6, -4.4], [-3.4, -2.6]], [[-5, -8], [-0.6, -9.4]], [[2.4, -9.4], [6.2, -8]], [[6.6, -5], [3.4, -2.6]], [[6.4, 5], [3.4, 2.8]], [[-5.4, 5], [-3.2, 2.8]], [[-11, -3], [-9, 5]], [[11, -5], [11, 5]], [[-5, 8], [0, 9]], [[2.4, 9], [6.6, 7.2]]]) thing('rope', () => { const n = 6, bend = between(-0.8, 0.8), P = (t) => [lerp(a, b, t)[0] + bend * sin(t * PI), lerp(a, b, t)[1] + bend * sin(t * PI), 1.6 - sin(t * PI)]; for (let i = 0; i < n; i++) pipe(P(i / n), P((i + 1) / n), 0.2, 'gun', 6); });
    bits(5, 0, 0, 12, 19);
  },

  /** Dark stones around an empty middle. One spot is free, for the rock that isn't one. */
  rocks() {
    ROCKS.forEach(([x, y, r, long], i) => stone(x, y, r, long, i + 3));
    for (let i = 0; i < 70; i++) { const [x, y, r] = pick(ROCKS), a = between(0, 2 * PI), d = r * between(1.15, 1.9), at = [x + d * cos(a), y + d * sin(a)]; if (hypot(...at) < 9 || abs(at[0]) > 45 || abs(at[1]) > 36 || hypot(at[0] - SLEEPER[0], at[1] - SLEEPER[1]) < SLEEPER[2]) continue; stone(...at, between(0.3, 1.3), between(0.7, 1), i + 40); }
    // Somebody moored here once
    thing('mooring', () => { box(0, 0, 4.4, 3, 0, 0.8, 'dark', { cut: 0.6 }); box(-0.4, 0, 2.4, 1.8, 0.8, 0.5, 'red', { cut: 0.4 }); pipe([1.6, 0, 0.8], [6.8, 1.6, 0.4], [[0, 0.3], [0.8, 0.24], [1, 0.05]], 'gun', 7); for (const s of [-1, 1]) box(-1, s * 1.9, 0.8, 1.6, -0.4, 0.8, 'gun'); }, { x: -25, y: -10, z: 13, turn: -0.5 });
  },
};
const ROCKS = [[-24, -11, 13, 0.82], [15, -20, 9.5, 0.9], [-9, 22, 8.5, 0.8], [-33, 14, 6, 0.9], [36, -6, 6.5, 0.75], [1, -27, 4, 0.9], [13, 27, 4.6, 0.8], [33, 24, 3.6, 0.9], [-21, 28, 3.4, 0.8], [30, -20, 3, 0.9], [-40, -2, 3, 0.8], [-5, -15, 2.4, 0.85], [8, 15, 2.2, 0.9]];
/** Where the sleeping animal goes: x, y, and how far from there is free. */
const SLEEPER = [23, 9, 10.5];
/** A stone with flat sides, broken off by the cold, and a few hollows. */
function stone(x, y, r, long, n) {
  let own = n * 7919 + 13; const die = () => { own = (own * 16807) % 2147483647; return own / 2147483647; };
  const way = () => { const z = die() * 2 - 1, a = die() * 2 * PI, q = Math.sqrt(1 - z * z); return [q * cos(a), q * sin(a), z]; };
  const sides = [...Array(17).keys()].map(() => [way(), 0.66 + die() * 0.3]), pits = [...Array(r > 2 ? 9 : 2).keys()].map(() => [way(), 0.1 + die() ** 2 * 0.36]), waves = [...Array(14).keys()].map((i) => [way(), 2.2 * 1.35 ** i, die() * 6, 0.045 / 1.36 ** i]);
  bpy.ops.mesh.primitive_ico_sphere_add({ subdivisions: r > 6 ? 7 : r > 2 ? 6 : 4, radius: 1 });
  const ob = C.active_object, m = ob.data, count = m.vertices.length, co = new Float32Array(count * 3); m.vertices.foreach_get('co', co);
  for (let i = 0; i < count; i++) {
    const d = unit([co[i * 3], co[i * 3 + 1], co[i * 3 + 2]]); let far = 1.02;
    for (const [s, k] of sides) { const c = dot(d, s); if (c > 0.05) { const f = k / c, w = 0.012, q = max(0, 1 - abs(far - f) / w); far = min(far, f) - q * q * w * 0.25; } }
    for (const [p, k] of pits) { const c = (hypot(...sub(d, p)) / k) * (1 + 0.16 * sin(dot(d, waves[3][0]) * 9 + k * 40) + 0.1 * sin(dot(d, waves[5][0]) * 21)); if (c < 1.25) far += c < 1 ? -0.3 * k * (1 - c * c) + 0.05 * k * c : 0.05 * k * (1.25 - c) * 4; }
    for (const [p, f, o, k] of waves) far += k * sin(dot(d, p) * f * 2 + o);
    for (let j = 0; j < 3; j++) co[i * 3 + j] = d[j] * far * r * U * [1, long, 1][j];
  }
  m.vertices.foreach_set('co', co); m.polygons.foreach_set('use_smooth', new Array(m.polygons.length).fill(true)); m.update(); m.materials.append(slots[slot.stone]);
  ob.name = 'stone'; ob.location = [x * U, -y * U, 0]; ob.rotation_euler = [0, 0, die() * 6]; things.push(ob);
}
const tone3 = ['hull', 'dark', 'dark', 'bare'];

make[place]();

// ---------- the light: soft and from all around, since the places turn with the ship
scene.render.engine = 'CYCLES'; scene.view_settings.view_transform = 'AgX'; scene.view_settings.exposure = params.exposure ?? 0.2; scene.view_settings.look = 'AgX - Medium High Contrast';
const w = scene.world ?? (scene.world = D.worlds.new('air')); w.use_nodes = true;
const air = w.node_tree.nodes.get('Background'); air.inputs.get('Color').default_value = [0.55, 0.62, 0.8, 1]; air.inputs.get('Strength').default_value = 0.12;
for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, l = D.lights.new('sun', 'SUN'), d = unit([-cos(a), -sin(a), place === 'rocks' ? -0.7 : -1.1]); l.energy = 0.42; l.angle = 0.35; l.color = linear('#fff3e6'); const ob = D.objects.new('sun', l); ob.rotation_euler = [Math.acos(-d[2]), 0, Math.atan2(d[0], -d[1]) + PI]; scene.collection.objects.link(ob); }
const [wide, high] = HALF[place], eye = D.objects.new('eye', D.cameras.new('eye')); eye.data.type = 'ORTHO'; eye.data.ortho_scale = max(wide, high) * 2 * U; eye.data.clip_end = 200; eye.location = [0, 0, 60]; eye.rotation_euler = [0, 0, 0]; scene.collection.objects.link(eye); scene.camera = eye;
scene.render.film_transparent = true;
if (layer !== 'body') {
  // Only what shines, in plain white, and whatever lies over it cuts it out. pack.py gives it its color
  const { nodes, links } = slots[slot[layer]].node_tree; nodes.clear(); const e = nodes.new('ShaderNodeEmission'), o = nodes.new('ShaderNodeOutputMaterial'); links.new(e.outputs[0], o.inputs[0]);
  slots.forEach((m, i) => { if (i === slot[layer]) return; const { nodes: n, links: l } = m.node_tree; n.clear(); const h = n.new('ShaderNodeHoldout'), q = n.new('ShaderNodeOutputMaterial'); l.new(h.outputs[0], q.inputs[0]); });
  scene.view_settings.view_transform = 'Raw'; scene.view_settings.look = 'None'; scene.view_settings.exposure = 0;
}
const r = await ba.render.frame({ path: `${out}/${params.file ?? `${place}-${layer}`}.png`, width: round(wide * 2 * scale), height: round(high * 2 * scale), samples: layer === 'body' ? samples : 8, engine: 'CYCLES', device: 'CPU', attach: 'none' });
if (params.blend) await ba.session.save({ path: `${out}/${place}.blend` });
return { place, layer, ms: r.elapsed_ms, faces: things.reduce((n, ob) => n + ob.data.polygons.length, 0) };
