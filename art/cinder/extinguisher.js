// A fire extinguisher, lying down, seen from straight above. It points along x, with its handle ahead. In units of the game.
const { out, scale = 160, samples = 64, engine = "CYCLES", width = 320, height = 320 } = params;
await ba.session.reset({ width, height, fps: 24 });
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
armor('deck', '#262930', { rough: 0.62, metal: 0.2, seams: 0, vary: 0.1 }); armor('deck2', '#1f2127', { rough: 0.62, metal: 0.2, seams: 0, vary: 0.1 }); armor('deck3', '#2c2f36', { rough: 0.6, metal: 0.2, seams: 0, vary: 0.1 }); armor('wall', '#7a7e88', { rough: 0.45, metal: 0.4, seams: 0, vary: 0.05 });
armor('bonedim', '#8d867a', { chip: 0.6, under: '#34373f', seams: 0, rough: 0.6 }); armor('well', '#07080a', { seams: 0 }); armor('air', '#56666e', { seams: 0, rough: 0.4 }); armor('fire', '#a3141c', { chip: 0.1, seams: 0, rough: 0.35, metal: 0.1 }); armor('cable', '#8e2a24', { seams: 0, rough: 0.5 });
light('glowline', '#ff4a26', 0.6); light('screen', '#7fc0ff', 1.1); light('screen2', '#7fc0ff', 0.22);
light('window', '#ffd9a0', 5); light('white', '#bfe9ff', 5); light('drive', '#ff6a30', 3); light('core', '#ff4a26', 4); light('signal', '#ff3b30', 8);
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

const U = 0.42, S = (p) => p.map((v) => v * U), pipe = (a, b, rs, key, n = 18, end = key) => tube(S(a), S(b), rs.map(([t, r]) => [t, r * U]), key, n, end);
pipe([-0.68, 0, 0.4], [0.3, 0, 0.4], [[0, 0.24], [0.06, 0.34], [0.84, 0.34], [0.96, 0.22], [1, 0.14]], 'fire', 22, 'dark');
pipe([-0.3, 0, 0.4], [-0.08, 0, 0.4], [[0, 0.35], [1, 0.35]], 'bone', 22); pipe([-0.62, 0, 0.4], [-0.55, 0, 0.4], [[0, 0.355], [1, 0.355]], 'edge', 22);
pipe([0.28, 0, 0.4], [0.5, 0, 0.4], [[0, 0.12], [0.4, 0.12], [0.45, 0.16], [1, 0.14]], 'gun', 12);
block(world(0.5 * U, 0, 0.55 * U), rect(0.5 * U, 0.12 * U, 0.02 * U), 0.06 * U, 'dark', 0.01); block(world(0.44 * U, 0.02 * U, 0.42 * U), rect(0.16 * U, 0.44 * U, 0.03 * U), 0.08 * U, 'gun', 0.01);
const hose = [[0.44, 0.2], [0.42, 0.36], [0.28, 0.45], [0.08, 0.46], [-0.05, 0.45]]; for (let i = 0; i < 4; i++) pipe([...hose[i], 0.42], [...hose[i + 1], 0.42], [[0, 0.055], [1, 0.055]], 'pit', 8);
pipe([-0.02, 0.45, 0.42], [-0.44, 0.45, 0.42], [[0, 0.06], [0.3, 0.07], [1, 0.14]], 'dark', 12, 'pit');
const m = D.meshes.new('extinguisher'); m.from_pydata(V, [], F); for (const q of slots) m.materials.append(q); m.polygons.foreach_set('material_index', K); m.update(); scene.collection.objects.link(D.objects.new('extinguisher', m));
scene.render.engine = engine; scene.view_settings.view_transform = 'AgX'; scene.view_settings.exposure = 0.35; scene.view_settings.look = 'AgX - Medium High Contrast';
const w = scene.world ?? (scene.world = D.worlds.new('air')); w.use_nodes = true; const air = w.node_tree.nodes.get('Background'); air.inputs.get('Color').default_value = [0.55, 0.62, 0.8, 1]; air.inputs.get('Strength').default_value = 0.12;
// Light from all around, because it turns in the game
for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, l = D.lights.new('sun', 'SUN'); l.energy = 0.55; l.angle = 0.35; l.color = linear('#fff3e6'); const ob = D.objects.new('sun', l), d = unit([-cos(a), -sin(a), -1.1]); ob.rotation_euler = [Math.acos(-d[2]), 0, Math.atan2(d[0], -d[1]) + PI]; scene.collection.objects.link(ob); }
const eye = D.objects.new('eye', D.cameras.new('eye')); eye.data.type = 'ORTHO'; eye.data.ortho_scale = 2 * U; eye.location = [0, 0, 40]; eye.rotation_euler = [0, 0, 0]; scene.collection.objects.link(eye); scene.camera = eye; scene.render.film_transparent = true;
await ba.session.save({ path: `${out}/extinguisher.blend` });
await ba.render.frame({ path: `${out}/extinguisher.png`, width: 2 * scale, height: 2 * scale, samples, engine, device: 'CPU', attach: 'none' });
