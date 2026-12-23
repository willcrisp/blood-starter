// The player of WFTL: a small mech of our own, rigged. It faces along x, z is up, sizes are meters of the game.
// Everything in the material 'paint' takes the player's color.
const { out, jobs = ['hero'], samples = 32, size = 320, paint = '#dfe2e8', save = false } = params;
await ba.session.reset({ width: 960, height: 960, fps: 24 });
for (const ob of Array.from(D.objects)) D.objects.remove(ob);
const scene = C.scene;
const { PI, cos, sin, max, min, hypot, abs, atan2, acos, sqrt } = Math;
const linear = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), mul = (a, k) => a.map((v) => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => mul(a, 1 / (hypot(...a) || 1)), lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// ---------- materials. Dirt, seams and chips stick to the rest pose (attribute 'rest'), so they don't swim when it moves
const slots = [], slot = {};
function armor(key, hex, { chip = 0, under = '#6b6f78', rough = 0.5, metal = 0.35, seams = 1 } = {}) {
  const mat = D.materials.new(key); mat.use_nodes = true;
  const { nodes, links } = mat.node_tree, skin = nodes.get('Principled BSDF');
  skin.inputs.get('Base Color').default_value = [...linear(hex), 1]; skin.inputs.get('Roughness').default_value = rough; skin.inputs.get('Metallic').default_value = metal;
  const N = (t, set = {}) => { const n = nodes.new(t); for (const [k, v] of Object.entries(set)) n[k] = v; return n; };
  const J = (a, b) => links.new(a, b);
  const M = (operation, a, b) => { const n = N('ShaderNodeMath', { operation }); [a, b].forEach((v, i) => { if (typeof v === 'number') n.inputs[i].default_value = v; else if (v) J(v, n.inputs[i]); }); return n.outputs[0]; };
  const range = (v, a, b, x, y) => { const m = N('ShaderNodeMapRange'); J(v, m.inputs[0]); [a, b, x, y].forEach((q, i) => { m.inputs[i + 1].default_value = q; }); return m.outputs[0]; };
  const rest = N('ShaderNodeAttribute'); rest.attribute_name = 'rest';
  const noise = (scale, detail) => { const n = N('ShaderNodeTexNoise'); J(rest.outputs.get('Vector'), n.inputs.get('Vector')); n.inputs.get('Scale').default_value = scale; n.inputs.get('Detail').default_value = detail; n.inputs.get('Roughness').default_value = 0.65; return n.outputs[0]; };
  const dirt = noise(2.2, 6), fine = noise(11, 5);
  const uv = N('ShaderNodeUVMap'); uv.uv_map = 'box';
  const b = N('ShaderNodeTexBrick'); b.offset = 0.37; J(uv.outputs[0], b.inputs.get('Vector'));
  for (const [k, v] of [['Color1', [0, 0, 0, 1]], ['Color2', [1, 1, 1, 1]], ['Mortar', [0.5, 0.5, 0.5, 1]], ['Scale', 1], ['Brick Width', 0.43], ['Row Height', 0.21], ['Mortar Size', 0.005], ['Mortar Smooth', 0.1]]) b.inputs.get(k).default_value = v;
  const tone = M('MULTIPLY', range(b.outputs.get('Color'), 0, 1, 0.92, 1.06), range(dirt, 0.3, 0.68, 0.7, 1.1));
  const shade = M('MULTIPLY', tone, M('SUBTRACT', 1, M('MULTIPLY', b.outputs.get('Fac'), 0.5 * seams)));
  const base = N('ShaderNodeMix', { data_type: 'RGBA' });
  base.inputs[6].default_value = [...linear(hex), 1]; base.inputs[7].default_value = [...linear(under), 1];
  if (chip) J(range(M('ADD', M('MULTIPLY', fine, 0.62), M('MULTIPLY', dirt, 0.38)), 0.62 - chip * 0.12, 0.64 - chip * 0.12, 0, 1), base.inputs[0]); else base.inputs[0].default_value = 0;
  const col = N('ShaderNodeVectorMath', { operation: 'SCALE' }); J(base.outputs[2], col.inputs[0]); J(shade, col.inputs.get('Scale')); J(col.outputs[0], skin.inputs.get('Base Color'));
  J(range(fine, 0.3, 0.7, rough - 0.1, rough + 0.12), skin.inputs.get('Roughness'));
  slot[key] = slots.length; slots.push(mat);
}
const lamps = [];
function light(key, hex, power) {
  const mat = D.materials.new(key); mat.use_nodes = true; const s = mat.node_tree.nodes.get('Principled BSDF');
  s.inputs.get('Base Color').default_value = [0.01, 0.01, 0.01, 1]; s.inputs.get('Emission Color').default_value = [...linear(hex), 1]; s.inputs.get('Emission Strength').default_value = power;
  lamps.push([s, power]); slot[key] = slots.length; slots.push(mat);
}
armor('paint', paint, { chip: 0.35, rough: 0.45, metal: 0.1 }); armor('paintedge', paint, { chip: 0.9, under: '#a4a8b0', rough: 0.4, metal: 0.2, seams: 0 });
armor('hull', '#454a55', { rough: 0.5 }); armor('dark', '#24272e', { rough: 0.55 }); armor('edge', '#8a8f9a', { rough: 0.36, metal: 0.6, seams: 0 });
armor('bone', '#d8d0c2', { chip: 0.5, metal: 0.05 }); armor('gun', '#4a4d55', { rough: 0.36, metal: 0.75, seams: 0 }); armor('pit', '#101116', { rough: 0.7, metal: 0.2, seams: 0 });
light('visor', '#bfe9ff', 7); light('drive', '#5fb0ff', 4.5); light('lamp', '#ffd9a0', 6);
const edgeOf = { paint: 'paintedge', pit: 'pit', visor: 'visor', drive: 'drive', lamp: 'lamp', gun: 'gun' };

// ---------- the bones. The joints of a leg come from the same sums that move it later
const HIP = 1.12, ANKLE = 0.2, THIGH = 0.62, SHIN = 0.62, LEG = 0.37;
/** Angles of thigh and shin, from straight down towards x, that put the ankle at x, z as seen from the hip. */
function bend(x, z) {
  const d = min(hypot(x, z), THIGH + SHIN - 0.004), at = atan2(x, -z);
  const a = acos((THIGH ** 2 + d * d - SHIN ** 2) / (2 * THIGH * d)), t = at + a;
  return [t, atan2(d * sin(at) - THIGH * sin(t), d * cos(at) - THIGH * cos(t))];
}
const [T0, S0] = bend(-0.04, ANKLE - HIP);
const knee = [THIGH * sin(T0), HIP - THIGH * cos(T0)];
const bones = { root: [[0, 0, 0], [0.3, 0, 0], null], hips: [[0, 0, HIP], [0, 0, 1.34], 'root'], torso: [[0, 0, 1.34], [0, 0, 1.9], 'hips'], head: [[0.24, 0, 1.86], [0.24, 0, 2.15], 'torso'] };
const both = (fn) => { fn(1, '.L'); fn(-1, '.R'); };
both((s, n) => Object.assign(bones, {
  [`pad${n}`]: [[0, s * 0.72, 1.78], [0, s * 0.72, 2.0], 'torso'],
  [`upper${n}`]: [[0, s * 0.72, 1.78], [-0.08, s * 0.8, 1.32], 'torso'], [`fore${n}`]: [[-0.08, s * 0.8, 1.32], [0.56, s * 0.78, 1.32], `upper${n}`], [`hand${n}`]: [[0.56, s * 0.78, 1.32], [0.86, s * 0.78, 1.32], `fore${n}`],
  [`thigh${n}`]: [[0, s * LEG, HIP], [knee[0], s * LEG, knee[1]], 'hips'], [`shin${n}`]: [[knee[0], s * LEG, knee[1]], [-0.04, s * LEG, ANKLE], `thigh${n}`], [`foot${n}`]: [[-0.04, s * LEG, ANKLE], [0.4, s * LEG, 0.08], `shin${n}`],
}));

// ---------- shapes, each stuck to one bone
const V = [], F = [], K = [], G = [];
let bone = 'root';
function face(ids, key, from) {
  const pts = ids.map((i) => V[i]); let n = [0, 0, 0]; pts.forEach((p, i) => { n = add(n, cross(p, pts[(i + 1) % pts.length])); });
  F.push(dot(n, sub(mul(pts.reduce(add), 1 / pts.length), from)) < 0 ? ids.toReversed() : ids); K.push(key); G.push(bone);
}
const spin = (a, { roll = 0, pitch = 0, yaw = 0 }) => { let [x, y, z] = a;[y, z] = [y * cos(roll) - z * sin(roll), y * sin(roll) + z * cos(roll)];[x, z] = [x * cos(pitch) + z * sin(pitch), z * cos(pitch) - x * sin(pitch)]; return [x * cos(yaw) - y * sin(yaw), x * sin(yaw) + y * cos(yaw), z]; };
/** A plate: `o` is the middle of its lower side, `poly` its outline, `h` its height, `top` how much smaller it is above. */
function plate(o, poly, h, key, { inset = 0.02, top = 1, ...turn } = {}) {
  const n = poly.length, at = V.length, c = mul(poly.reduce(add), 1 / n), put = (a, b, z) => V.push(add(o, spin([a, b, z], turn))), rim = max(h - inset, h * 0.4);
  const ring = (k, z, less = 0) => poly.forEach(([a, b]) => { const d = hypot(a - c[0], b - c[1]), q = k * max(0, 1 - less / d); put(c[0] + (a - c[0]) * q, c[1] + (b - c[1]) * q, z); });
  ring(1, 0); ring(1 + (top - 1) * (rim / h), rim); ring(top, h, inset * 1.3);
  const from = add(o, spin([...c, h / 2], turn)), r = [...Array(n).keys()];
  face(r.map((i) => at + i), key, from); face(r.map((i) => at + 2 * n + i), key, from);
  for (const i of r) { const j = (i + 1) % n; face([at + i, at + j, at + n + j, at + n + i], key, from); face([at + n + i, at + n + j, at + 2 * n + j, at + 2 * n + i], edgeOf[key] ?? 'edge', from); }
}
const rect = (l, w, k = 0) => (k ? [[-l / 2 + k, -w / 2], [l / 2 - k, -w / 2], [l / 2, -w / 2 + k], [l / 2, w / 2 - k], [l / 2 - k, w / 2], [-l / 2 + k, w / 2], [-l / 2, w / 2 - k], [-l / 2, -w / 2 + k]] : [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]]);
function tube(a, b, r0, r1, key, n = 10, end = key) {
  const u = unit(sub(b, a)), v = unit(cross(u, abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), w = cross(u, v), at = V.length, all = [...Array(n).keys()];
  for (const [o, r] of [[a, r0], [b, r1]]) for (const i of all) { const q = (i / n) * 2 * PI; V.push(add(o, add(mul(v, r * cos(q)), mul(w, r * sin(q))))); }
  const mid = lerp(a, b, 0.5); for (const i of all) { const j = (i + 1) % n; face([at + i, at + j, at + n + j, at + n + i], key, mid); }
  face(all, key, mid); F[F.length - 1] = F.at(-1).map((i) => i % n + at); face(all.map((i) => at + n + i), end, mid);
}
const slats = (o, l, w, n, turn = {}) => { plate(o, rect(l, w), 0.015, 'pit', { inset: 0.002, ...turn }); for (let i = 0; i < n; i++) plate(add(o, spin([(i + 0.5) / n * l - l / 2, 0, 0.012], turn)), rect(l / n * 0.45, w * 0.92), 0.02, 'gun', { inset: 0.004, ...turn }); };

bone = 'hips';
plate([0, 0, 0.98], rect(0.42, 0.44, 0.08), 0.3, 'dark', { top: 0.9 }); plate([0.2, 0, 0.92], rect(0.1, 0.24, 0.03), 0.3, 'paint'); tube([0, -0.32, HIP], [0, 0.32, HIP], 0.12, 0.12, 'gun'); tube([0, 0, 1.2], [0, 0, 1.42], 0.2, 0.2, 'gun', 12);
bone = 'torso';
const chest = [[0.4, -0.2], [0.4, 0.2], [0.24, 0.54], [-0.22, 0.56], [-0.36, 0.36], [-0.36, -0.36], [-0.22, -0.56], [0.24, -0.54]];
plate([0, 0, 1.38], chest, 0.5, 'hull', { inset: 0.05, top: 0.94 }); plate([0.02, 0, 1.34], chest.map((p) => mul(p, 0.8)), 0.1, 'dark');
both((s) => {
  plate([0.02, s * 0.33, 1.86], [[0.27, -0.14], [0.2, 0.17], [-0.2, 0.17], [-0.27, 0.06], [-0.27, -0.14]].map(([a, b]) => [a, s * b]), 0.07, 'paint', { inset: 0.015 });
  plate([-0.1, s * 0.34, 1.93], rect(0.17, 0.13, 0.03), 0.03, 'hull', { inset: 0.008 }); plate([0.12, s * 0.36, 1.93], rect(0.05, 0.16), 0.015, 'bone', { inset: 0.003 });
  plate([0.36, s * 0.22, 1.5], rect(0.3, 0.26, 0.05), 0.07, 'paint', { pitch: 1.35, yaw: s * 0.4 }); plate([0.43, s * 0.27, 1.6], rect(0.05, 0.07), 0.03, 'lamp', { pitch: 1.35, yaw: s * 0.4, inset: 0.004 });
  tube([0, s * 0.5, 1.78], [0, s * 0.62, 1.78], 0.13, 0.12, 'gun');
});
slats([-0.16, 0, 1.885], 0.2, 0.22, 4); slats([0.395, 0, 1.68], 0.16, 0.2, 4, { pitch: 1.5 });
both((s) => { slats([-0.02, s * 0.55, 1.62], 0.26, 0.2, 5, { roll: -s * 1.5 }); tube([0.12, s * 0.16, 1.12], [0.24, s * 0.28, 1.4], 0.035, 0.035, 'edge', 8); tube([-0.14, s * 0.2, 1.1], [-0.3, s * 0.26, 1.42], 0.04, 0.04, 'gun', 8); plate([-0.29, s * 0.4, 1.86], rect(0.12, 0.2, 0.03), 0.05, 'dark', { inset: 0.01 }); });
plate([0.22, 0, 1.86], rect(0.44, 0.36, 0.07), 0.03, 'pit', { inset: 0.005 });
// The pack: two engines that glow, and a cooler between them
plate([-0.5, 0, 1.36], rect(0.36, 0.78, 0.08), 0.56, 'dark', { top: 0.95, inset: 0.03 }); plate([-0.38, 0, 1.88], rect(0.2, 0.32, 0.03), 0.05, 'paint'); slats([-0.58, 0, 1.92], 0.17, 0.24, 4);
both((s) => { tube([-0.54, s * 0.27, 1.8], [-0.56, s * 0.27, 1.99], 0.135, 0.125, 'hull', 12); tube([-0.56, s * 0.27, 1.985], [-0.56, s * 0.27, 1.995], 0.1, 0.1, 'pit', 12); tube([-0.56, s * 0.27, 1.99], [-0.56, s * 0.27, 2.0], 0.07, 0.07, 'drive', 12); plate([-0.68, s * 0.27, 1.45], rect(0.1, 0.16, 0.03), 0.3, 'gun'); });
tube([-0.4, 0.2, 1.88], [-0.52, 0.21, 2.34], 0.014, 0.006, 'gun', 6);
bone = 'head';
plate([0.27, 0, 1.88], [[0.21, -0.09], [0.21, 0.09], [0.1, 0.16], [-0.14, 0.15], [-0.18, 0.08], [-0.18, -0.08], [-0.14, -0.15], [0.1, -0.16]], 0.2, 'hull', { top: 0.86, inset: 0.03 });
plate([0.2, 0, 2.07], rect(0.24, 0.12, 0.03), 0.05, 'paint', { inset: 0.012 });
plate([0.42, 0, 2.01], [[0.05, -0.08], [0.05, 0.08], [-0.03, 0.14], [-0.06, 0.13], [-0.02, 0], [-0.06, -0.13], [-0.03, -0.14]], 0.07, 'visor', { inset: 0.01 });
both((s) => plate([0.22, s * 0.16, 1.96], rect(0.14, 0.05), 0.1, 'gun', { inset: 0.01 }));

both((s, n) => {
  bone = `upper${n}`;
  tube([0, s * 0.6, 1.78], [0, s * 0.86, 1.78], 0.16, 0.16, 'gun', 12); tube([-0.01, s * 0.75, 1.72], [-0.08, s * 0.8, 1.36], 0.1, 0.085, 'gun');
  bone = `pad${n}`;
  // Big shoulders in layers: most of the color that one sees from above
  const wide = [[0.36, -0.17], [0.3, 0.16], [0.2, 0.25], [-0.24, 0.25], [-0.36, 0.12], [-0.36, -0.17]].map(([a, b]) => [a, s * b]);
  plate([0, s * 0.78, 1.84], wide.map((p) => mul(p, 1.06)), 0.1, 'dark', { roll: -s * 0.2, inset: 0.02 }); plate([0, s * 0.78, 1.92], wide, 0.14, 'paint', { roll: -s * 0.2, inset: 0.035, top: 0.92 });
  plate([-0.04, s * 0.78, 2.05], rect(0.3, 0.2, 0.05), 0.045, 'paint', { roll: -s * 0.2, inset: 0.012 }); plate([0.21, s * 0.78, 2.05], rect(0.05, 0.26), 0.014, 'bone', { roll: -s * 0.2, inset: 0.003 });
  slats([-0.26, s * 0.77, 2.052], 0.1, 0.17, 3, { roll: -s * 0.2 });
  bone = `fore${n}`;
  tube([-0.08, s * 0.68, 1.32], [-0.08, s * 0.79, 1.32], 0.11, 0.11, 'gun', 12);
  plate([0.24, s * 0.78, 1.19], [[0.33, -0.1], [0.33, 0.1], [0.05, 0.16], [-0.24, 0.14], [-0.24, -0.14], [0.05, -0.15]].map(([a, b]) => [a, s * b]), 0.25, 'hull', { inset: 0.035 });
  plate([0.27, s * 0.79, 1.43], [[0.25, -0.07], [0.25, 0.07], [0.04, 0.12], [-0.2, 0.1], [-0.2, -0.1], [0.04, -0.11]].map(([a, b]) => [a, s * b]), 0.05, 'paint', { inset: 0.014 }); plate([0.4, s * 0.79, 1.48], rect(0.12, 0.07, 0.02), 0.025, 'dark', { inset: 0.006 });
  bone = `hand${n}`;
  tube([0.54, s * 0.77, 1.32], [0.66, s * 0.77, 1.32], 0.09, 0.1, 'gun', 10); plate([0.7, s * 0.77, 1.2], rect(0.11, 0.24, 0.03), 0.24, 'dark');
  // A clamp of three claws, made to hold a power cell
  for (const [y, z] of [[-0.09, 1.36], [0.09, 1.36], [0, 1.2]]) { plate([0.82, s * 0.77 + y, z], [[-0.08, -0.03], [0.05, -0.03], [0.11, 0], [0.05, 0.03], [-0.08, 0.03]], 0.07, 'edge', { inset: 0.012 }); }
  bone = `thigh${n}`;
  tube([0, s * (LEG - 0.12), HIP], [0, s * (LEG + 0.12), HIP], 0.14, 0.14, 'gun', 12); tube([0, s * LEG, HIP], [knee[0], s * LEG, knee[1]], 0.09, 0.08, 'gun');
  const tilt = (a) => ({ pitch: PI / 2 - a }), on = (a, b, t, off) => { const d = unit([b[0] - a[0], 0, b[1] - a[1]]); return [a[0] + (b[0] - a[0]) * t - d[2] * off, s * LEG, a[1] + (b[1] - a[1]) * t + d[0] * off]; };
  plate(on([0, HIP], knee, 0.52, -0.1), rect(0.42, 0.27, 0.06), 0.2, 'hull', tilt(T0)); plate(on([0, HIP], knee, 0.5, 0.1), rect(0.36, 0.2, 0.05), 0.05, 'paint', { ...tilt(T0), inset: 0.012 });
  bone = `shin${n}`;
  tube([knee[0], s * (LEG - 0.13), knee[1]], [knee[0], s * (LEG + 0.13), knee[1]], 0.115, 0.115, 'gun', 12);
  plate(on(knee, [-0.04, ANKLE], 0.5, -0.1), rect(0.54, 0.26, 0.06), 0.22, 'hull', { ...tilt(S0), top: 0.86 }); plate(on(knee, [-0.04, ANKLE], 0.36, 0.12), rect(0.36, 0.17, 0.05), 0.05, 'paint', { ...tilt(S0), inset: 0.012 });
  bone = `foot${n}`;
  tube([-0.04, s * (LEG - 0.13), ANKLE], [-0.04, s * (LEG + 0.13), ANKLE], 0.09, 0.09, 'gun', 10);
  plate([0.08, s * LEG, 0], [[0.36, -0.12], [0.36, 0.12], [0.08, 0.18], [-0.3, 0.14], [-0.3, -0.14], [0.08, -0.18]], 0.15, 'dark', { inset: 0.03, top: 0.92 }); plate([0.24, s * LEG, 0.13], [[0.17, -0.09], [0.17, 0.09], [-0.1, 0.14], [-0.1, -0.14]], 0.05, 'paint', { inset: 0.012 });
});

// ---------- two meshes, legs and the rest, so that the game can turn them apart
const arm = D.objects.new('mech', D.armatures.new('mech')); scene.collection.objects.link(arm); C.view_layer.objects.active = arm; arm.select_set(true);
bpy.ops.object.mode_set({ mode: 'EDIT' });
for (const [name, [a, b, up]] of Object.entries(bones)) { const e = arm.data.edit_bones.new(name); e.head = a; e.tail = b; if (up) e.parent = arm.data.edit_bones.get(up); }
bpy.ops.object.mode_set({ mode: 'OBJECT' });
const isLeg = (n) => /^(hips|thigh|shin|foot|root)/.test(n);
function skin(name, want) {
  const id = new Map(), vs = [], fs2 = [], ks = [], who = [], uv = [];
  F.forEach((f, i) => { if (!want(G[i])) return; fs2.push(f.map((v) => { if (!id.has(v)) { id.set(v, vs.length); vs.push(V[v]); who.push(G[i]); } return id.get(v); })); ks.push(slot[K[i]]);
    const p = f.map((v) => V[v]); let n = [0, 0, 0]; p.forEach((q, k) => { n = add(n, cross(q, p[(k + 1) % p.length])); }); n = n.map(abs);
    const [a, b] = n[2] >= n[0] && n[2] >= n[1] ? [0, 1] : n[0] > n[1] ? [1, 2] : [0, 2]; for (const q of p) uv.push(q[a] + 0.11, q[b] + 0.07); });
  const mesh = D.meshes.new(name); mesh.from_pydata(vs, [], fs2); for (const m of slots) mesh.materials.append(m); mesh.polygons.foreach_set('material_index', ks);
  mesh.uv_layers.new({ name: 'box' }).data.foreach_set('uv', uv); mesh.attributes.new('rest', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', vs.flat()); mesh.update();
  const ob = D.objects.new(name, mesh); scene.collection.objects.link(ob); ob.parent = arm;
  for (const b of new Set(who)) ob.vertex_groups.new({ name: b }).add(who.flatMap((w, i) => (w === b ? [i] : [])), 1, 'REPLACE');
  const mod = ob.modifiers.new('rig', 'ARMATURE'); mod.object = arm; return ob;
}
const legs = skin('legs', isLeg), body = skin('body', (n) => !isLeg(n));

// ---------- moves. A pose is turns around the axes of the mech, one joint on top of the other
const mat3 = (a, b) => a.map((r) => [0, 1, 2].map((c) => r[0] * b[0][c] + r[1] * b[1][c] + r[2] * b[2][c])), flip = (m) => [0, 1, 2].map((r) => [0, 1, 2].map((c) => m[c][r]));
const euler = (t) => flip([[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((a) => spin(a, t)));
const quat = (m) => { const w = sqrt(max(1e-9, 1 + m[0][0] + m[1][1] + m[2][2])) / 2; return [w, (m[2][1] - m[1][2]) / (4 * w), (m[0][2] - m[2][0]) / (4 * w), (m[1][0] - m[0][1]) / (4 * w)]; };
const own = {}; for (const n of Object.keys(bones)) { const m = arm.data.bones.get(n).matrix_local; own[n] = [0, 1, 2].map((r) => [0, 1, 2].map((c) => m[r][c])); }
/** `at` moves the hips; `feet` are [x, lift, tilt] for left and right; the rest are turns. */
function pose({ at = [0, 0, 0], feet = [[0, 0, 0], [0, 0, 0]], hips = {}, ...turns }) {
  const all = { hips, ...turns };
  ['.L', '.R'].forEach((n, i) => { const [x, z, tip] = feet[i], [t, s] = bend(x - at[0] - 0.04, ANKLE + z - HIP - at[2]), p = hips.pitch ?? 0; const a = T0 - t - p, b = S0 - s - p - a; all[`thigh${n}`] = { pitch: a }; all[`shin${n}`] = { pitch: b }; all[`foot${n}`] = { pitch: tip - a - b - p }; });
  for (const n of ['.L', '.R']) { const u = all[`upper${n}`] ?? {}; all[`pad${n}`] = { pitch: (u.pitch ?? 0) * 0.22, roll: (u.roll ?? 0) * 0.3 }; }
  const made = {}; for (const n of Object.keys(bones)) made[n] = quat(mat3(flip(own[n]), mat3(euler(all[n] ?? {}), own[n])));
  return { made, at: flip(own.hips).map((_, r) => own.hips[0][r] * at[0] + own.hips[1][r] * at[1] + own.hips[2][r] * at[2]) };
}
const REACH = 0.72; // how far a foot goes ahead and back: one round of two steps is 4 * REACH meters
const step = (p) => { p = ((p % 1) + 1) % 1; if (p < 0.5) return [REACH * (1 - 4 * p), 0, 0]; const q = (p - 0.5) * 2; return [-REACH * cos(PI * q), 0.3 * sin(PI * q), 0.5 * sin(2 * PI * q) * (q < 0.5 ? 1 : 0.5)]; };
const gait = (p) => ({ at: [0.03, 0, -0.1 + 0.05 * cos(4 * PI * (p - 0.02))], feet: [step(p), step(p + 0.5)], hips: { yaw: -0.12 * cos(2 * PI * p) } });
const hold = (reach = 0) => ({ 'upper.L': { pitch: -0.95 - reach, yaw: -0.1 }, 'fore.L': { pitch: 0.95 + reach, yaw: -0.38 }, 'upper.R': { pitch: -0.95 - reach, yaw: 0.1 }, 'fore.R': { pitch: 0.95 + reach, yaw: 0.38 } });
const moves = {
  idle: [24, (p) => { const b = sin(2 * PI * p); return { at: [0, 0, -0.03 + 0.012 * b], torso: { pitch: 0.03 + 0.012 * b }, 'upper.L': { pitch: 0.1 }, 'upper.R': { pitch: 0.1 }, 'fore.L': { pitch: 0.12 - 0.02 * b, yaw: -0.1 }, 'fore.R': { pitch: 0.12 - 0.02 * b, yaw: 0.1 }, head: { yaw: 0.12 * b } }; }],
  run: [12, (p) => { const c = cos(2 * PI * p); return { ...gait(p), torso: { pitch: 0.2, yaw: 0.26 * c }, head: { pitch: -0.12, yaw: -0.14 * c }, 'upper.L': { pitch: 0.1 + 0.55 * c }, 'upper.R': { pitch: 0.1 - 0.55 * c }, 'fore.L': { pitch: -0.15, yaw: -0.15 }, 'fore.R': { pitch: -0.15, yaw: 0.15 } }; }],
  carry: [12, (p) => ({ ...gait(p), torso: { pitch: -0.06, yaw: 0.12 * cos(2 * PI * p) }, ...hold(0.04 * cos(4 * PI * p)) })],
  hold: [24, (p) => ({ at: [0, 0, -0.07], torso: { pitch: -0.04 }, ...hold(0.015 * sin(2 * PI * p)) })],
  work: [12, (p) => { const c = cos(2 * PI * p); return { at: [0.04, 0, -0.16], feet: [[0.2, 0, 0], [-0.22, 0, 0]], torso: { pitch: 0.24, yaw: 0.08 * c }, head: { pitch: 0.15 }, 'upper.L': { pitch: -0.75 - 0.3 * c }, 'upper.R': { pitch: -0.75 + 0.3 * c }, 'fore.L': { pitch: 0.6 + 0.12 * c, yaw: -0.5 }, 'fore.R': { pitch: 0.6 - 0.12 * c, yaw: 0.5 } }; }],
  down: [12, (p) => { const k = p * p * (3 - 2 * p); return { at: [-0.12 * k, 0, -0.55 * k], feet: [[0.3 * k, 0, 0], [0.12 * k, 0, 0]], hips: { yaw: 0.1 * k }, torso: { pitch: 0.62 * k, roll: 0.16 * k, yaw: 0.12 * k }, head: { pitch: 0.4 * k, yaw: -0.35 * k }, 'upper.L': { pitch: -0.2 * k, roll: 0.35 * k }, 'upper.R': { pitch: -0.35 * k, roll: -0.25 * k }, 'fore.L': { pitch: 0.75 * k, yaw: 0.3 * k }, 'fore.R': { pitch: 0.6 * k, yaw: 0.1 * k } }; }, true],
};
arm.animation_data_create();
const acts = {}, tracks = {};
for (const [name, [count, fn]] of Object.entries(moves)) {
  const act = acts[name] = D.actions.new(name); act.use_fake_user = true; arm.animation_data.action = act;
  const frames = [...Array(count + 1).keys()].map((i) => pose(fn(i / count)));
  tracks[name] = frames;
  const curve = (path, index, value) => { const fc = act.fcurve_ensure_for_datablock(arm, path, { index }); fc.keyframe_points.add(count + 1); fc.keyframe_points.foreach_set('co', frames.flatMap((f, i) => [i, value(f)])); for (const k of Array.from(fc.keyframe_points)) k.interpolation = 'LINEAR'; fc.update(); };
  for (const n of Object.keys(bones)) if (n !== 'root') for (let i = 0; i < 4; i++) curve(`pose.bones["${n}"].rotation_quaternion`, i, (f) => f.made[n][i]);
  for (let i = 0; i < 3; i++) curve('pose.bones["hips"].location', i, (f) => f.at[i]);
}
const play = (name, frame) => { const act = acts[name]; arm.animation_data.action = act; arm.animation_data.action_slot = act.slots[0]; scene.frame_set(frame); };

// ---------- light. From above it comes evenly from all sides, because the game turns the picture
scene.render.engine = 'BLENDER_EEVEE'; scene.view_settings.view_transform = 'AgX';
try { scene.view_settings.look = 'AgX - Medium High Contrast'; } catch {}
const ee = scene.eevee; ee.use_shadows = true; ee.use_raytracing = true;
const w = scene.world ?? (scene.world = D.worlds.new('air')); w.use_nodes = true; const air = w.node_tree.nodes.get('Background');
const suns = []; const aim = (ob, d) => { d = unit(d); ob.rotation_euler = [acos(-d[2]), 0, atan2(d[0], -d[1]) + PI]; };
const sun = (from, hex, energy, angle) => { const l = D.lights.new('sun', 'SUN'); l.energy = energy; l.angle = angle; l.color = linear(hex); const ob = D.objects.new('sun', l); aim(ob, mul(from, -1)); scene.collection.objects.link(ob); suns.push(ob); };
const lit = (kind) => { for (const s of suns.splice(0)) D.objects.remove(s); if (kind === 'top') { air.inputs.get('Color').default_value = [0.75, 0.82, 1, 1]; air.inputs.get('Strength').default_value = 0.45; sun([0.45, 0, 1], '#fff2e2', 3.2, 0.5); sun([-1, 0, 0.5], '#9cc0ff', 1.2, 0.5); scene.view_settings.exposure = 0.45; } else { air.inputs.get('Color').default_value = [0.55, 0.62, 0.8, 1]; air.inputs.get('Strength').default_value = 0.22; sun([5, -4, 8], '#fff0de', 4, 0.08); sun([-7, 8, 5], '#8fb4ff', 3.2, 0.1); sun([5, 7, 2], '#ffd2b0', 1, 0.2); scene.view_settings.exposure = 0.5; } };
const eye = D.objects.new('eye', D.cameras.new('eye')); scene.collection.objects.link(eye); scene.camera = eye;
const above = (wide = 4) => { eye.data.type = 'ORTHO'; eye.data.ortho_scale = wide; eye.location = [0, 0, 20]; eye.rotation_euler = [0, 0, 0]; lit('top'); };
const look = (from, to, lens) => { eye.data.type = 'PERSP'; eye.data.lens = lens; eye.location = from; aim(eye, sub(to, from)); lit('side'); };
const shot = (path, width, height, extra = {}) => ba.render.frame({ path: `${out}/${path}`, width, height, samples, engine: 'BLENDER_EEVEE', device: 'GPU', attach: 'none', ...extra });
const glow = { bloom: { threshold: 1.2, strength: 0.25, size: 6 } };
const power = (k) => lamps.forEach(([s, p]) => { s.inputs.get('Emission Strength').default_value = p * k; });
const done = {}, t0 = Date.now();
scene.render.film_transparent = true;
if (jobs.includes('hero')) {
  for (const [file, move, frame, from] of [['hero', 'idle', 0, [6.2, -5.2, 4.2]], ['back', 'run', 3, [-6, -5, 5]], ['carry', 'carry', 2, [6.4, 4.6, 5]]]) { play(move, frame); look(from, [0.1, 0, 1.15], 100); await shot(`${file}.png`, 960, 960, glow); }
  above(); for (const [m, f] of [['idle', 0], ['run', 0], ['run', 3], ['carry', 0], ['work', 0], ['down', 12]]) { play(m, f); power(m === 'down' ? 0.02 : 1); await shot(`look-${m}-${f}.png`, 480, 480); } power(1);
}
if (jobs.includes('glb') || save) { play('idle', 0); look([6.2, -5.2, 4.2], [0, 0, 1.1], 70); await ba.session.save({ path: `${out}/wftl-mech.blend` }); done.glb = await ba.export.glb({ path: `${out}/wftl-mech.glb`, objects: ['mech', 'legs', 'body'] }); }
if (jobs.includes('glb')) {
  // What glb.py needs to put the moves in the file, and a pose to check them against
  play('run', 3); const box = (o) => { const p = bulk.mesh_read({ object: o }).positions, r = [[9, 9, 9], [-9, -9, -9]]; for (let i = 0; i < p.length; i++) { r[0][i % 3] = min(r[0][i % 3], p[i]); r[1][i % 3] = max(r[1][i % 3], p[i]); } return r; };
  fs.write(`${out}/moves.json`, JSON.stringify({ fps: 24, own, tracks, check: { move: 'run', frame: 3, body: box('body'), legs: box('legs') } }));
}
if (jobs.includes('sheets')) {
  const list = [['idle', 0], ...[...Array(12).keys()].map((i) => ['run', i]), ...[...Array(12).keys()].map((i) => ['carry', i]), ['hold', 0], ...[...Array(12).keys()].map((i) => ['work', i]), ['down', 12]];
  above();
  const pass = async (kind) => { for (const [m, f] of list) { play(m, f); if (kind === 'color') power(m === 'down' ? 0.02 : 1); for (const layer of ['legs', 'body']) { const [on, off] = layer === 'legs' ? [legs, body] : [body, legs]; on.visible_camera = true; on.hide_render = false; off.visible_camera = false; off.hide_render = kind === 'mask' || layer === 'body'; await shot(`${kind}-${layer}-${m}-${f}.png`, size, size); } } };
  if (!jobs.includes('mask')) { await pass('color'); return { ms: Date.now() - t0 }; }
  // Where the player's color goes: white on paint, black elsewhere
  scene.view_settings.view_transform = 'Raw'; scene.view_settings.look = 'None'; scene.view_settings.exposure = 0;
  const flat = (v) => { const m = D.materials.new(`mask${v}`); m.use_nodes = true; const nt = m.node_tree, e = nt.nodes.new('ShaderNodeEmission'); e.inputs.get('Color').default_value = [v, v, v, 1]; nt.links.new(e.outputs[0], nt.nodes.get('Material Output').inputs.get('Surface')); return m; };
  const [no, yes] = [flat(0), flat(1)]; for (const ob of [legs, body]) slots.forEach((m, i) => { ob.data.materials[i] = m.name.startsWith('paint') ? yes : no; });
  await pass('mask');
}
return { ...done, faces: F.length, bones: Object.keys(bones).length, ms: Date.now() - t0 };
