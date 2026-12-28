// The first NPCs and dangers. Each makes its parts, with the front along x. `units` is how long it is in the game, in deck units.
import { PI, cos, sin, max, min, hypot, abs, floor, round, rnd, between, pick, reseed, done, sub, add3, mul3, unit, lerp, frame, world, shift, block, rect, disk, tube, loft, spot, plate, both, prof, turret, sheet, curve, horn, scute, ball, clouds, noise3 } from './kit.js';

// ---------------------------------------------------------------- the raider: two hulls that never belonged together, and a hooked claw
function raider() {
  reseed(77);
  const mix = ['hull', 'dark', 'rust', 'bare', 'ochre'], paint = (x) => (rnd() < 0.72 ? 'ochre' : pick(['rust', 'hull', 'bare']));
  const big = { long: [0.45, 1.3], thick: [0.05, 0.16], skip: 0.12 };
  // The main hull
  const h = loft([[-3.2, prof(0.9, 0.75, 0.35, -0.4, -0.8)], [-2.2, prof(1.25, 0.95, 0.4, -0.45, -1.0)], [0.6, prof(1.35, 0.9, 0.4, -0.45, -0.95)], [2.6, prof(1.0, 0.65, 0.3, -0.35, -0.7)], [3.7, prof(0.62, 0.42, 0.2, -0.25, -0.45)]], 'dark');
  for (const k of [0, 1, 7]) plate(h, k, -3.1, 3.6, k ? 2 : 3, (x) => paint(x), { ...big, busy: 0.6, lights: 0.08 });
  for (const k of [2, 6]) plate(h, k, -3.1, 3.6, 2, mix, big);
  // The claw on its left: a long hook of armor, with a sharpened edge
  const hook = [[1.2, 1.35, 0], [3.2, 2.05, 0], [5.4, 2.2, 0], [7.2, 1.55, -0.02], [8.5, 0.35, -0.05]];
  const wide = [0.62, 0.66, 0.56, 0.36, 0.05], N = 14;
  const sec = [...Array(N + 1).keys()].map((i) => { const t = i / N, [x, y] = curve(hook, t), w = curve(wide.map((v) => [v]), t)[0], z = w * 0.75; return { x, y, w, z }; });
  for (let i = 0; i < N; i++) {
    const a = sec[i], b = sec[i + 1], dir = Math.atan2(b.y - a.y, b.x - a.x), l = hypot(b.x - a.x, b.y - a.y), f = world((a.x + b.x) / 2, (a.y + b.y) / 2, -a.z * 0.6, dir), w = a.w, e = b.w;
    block(f, [[-l / 2 - 0.04, -w * 0.9], [l / 2, -e * 0.9], [l / 2, e * 0.9], [-l / 2 - 0.04, w * 0.9]], a.z * 1.15, 'dark', 0.05);
    const over = [[-l / 2 + 0.03, -w * 0.35], [l / 2 - 0.02, -e * 0.35], [l / 2 + 0.06, e * 0.98], [-l / 2 + 0.1, w * 0.98]];
    block(shift(f, 0, 0, a.z * 1.15), over, 0.1 + (i % 3) * 0.03, i % 5 === 3 ? 'rust' : 'ochre', 0.03);
    if (i > 5 && i < 13) block(shift(f, 0, -w * 0.88, a.z * 0.5), [[-l * 0.42, 0.12], [l * 0.42, 0.12], [l * 0.22, -0.36 * min(1, w * 2.4)]], 0.12, 'bone', 0.03); // teeth, along the inside
    if (i % 4 === 1) block(shift(f, 0, w * 0.2, a.z * 1.15 + 0.13), rect(l * 0.4, w * 0.5, 0.04), 0.06, 'dark', 0.015);
  }
  // The other prong was shot off: a stump with bare ribs, and a harpoon in it
  const st = loft([[1.4, prof(0.55, 0.5, 0.25, -0.3, -0.5)], [3.4, prof(0.5, 0.42, 0.2, -0.25, -0.42)], [4.1, prof(0.36, 0.3, 0.15, -0.2, -0.3)]].map(([x, p]) => [x, p.map(([y, z]) => [y - 1.55, z])]), 'dark');
  for (const k of [0, 1, 7, 6]) plate(st, k, 1.5, 3.6, k ? 1 : 2, ['rust', 'hull', 'ochre'], big);
  for (const [y, z] of [[-1.3, 0.12], [-1.8, 0.1], [-1.55, -0.15]]) tube([3.8, y, z], [4.5 + rnd() * 0.7, y + between(-0.1, 0.1), z], [[0, 0.05], [1, 0.035]], 'gun', 6);
  tube([3.0, -1.55, 0.55], [6.1, -1.42, 0.5], [[0, 0.16], [0.2, 0.16], [0.21, 0.09], [0.9, 0.07], [1, 0.07]], 'gun', 10); block(world(6.35, -1.41, 0.44, 0.04), [[-0.35, -0.24], [0.5, 0], [-0.35, 0.24], [-0.12, 0]], 0.1, 'bone', 0.02);
  // Behind: bare frames with stolen cargo in them
  for (const y of [-0.55, 0.55]) for (const z of [-0.35, 0.4]) tube([-6.3, y, z], [-3, y, z], [[0, 0.07], [1, 0.07]], 'gun', 6);
  for (let x = -6.2; x < -3; x += 0.62) { block(world(x, 0, 0.36), rect(0.12, 1.5), 0.14, 'bare', 0.02); if (x < -4.8) tube([x, -0.55, 0.42], [x + 0.6, 0.55, 0.42], [[0, 0.035], [1, 0.035]], 'gun', 5); }
  for (const [x, y, k, l] of [[-5.75, -1.02, 'red', 0.95], [-4.6, -1.04, 'hull', 1.1], [-3.6, -0.98, 'ochre', 0.7], [-5.6, 0.98, 'bare', 0.8], [-4.0, 1.0, 'rust', 0.9]]) { block(world(x, y, -0.35), rect(l, 0.72, 0.04), 0.78, k, 0.05); for (let i = 0; i < 4; i++) block(world(x - l * 0.33 + (i * l) / 4.6, y, 0.43), rect(0.06, 0.6), 0.035, 'dark', 0.01); }
  // And the core that you came for, in a cage
  ball(24, 16, () => 0.36, 'hottest', [-3.75, 0, 0.35]); for (let i = 0; i < 4; i++) { const a = (i / 4) * PI + 0.4; tube([-3.75 + cos(a) * 0.55, sin(a) * 0.55, 0.55], [-3.75 - cos(a) * 0.55, -sin(a) * 0.55, 0.55 + 0.2], [[0, 0.04], [1, 0.04]], 'gun', 6); } tube([-3.75, 0, 0.3], [-3.75, 0, 0.42], [[0, 0.6], [0.2, 0.66], [0.8, 0.66], [1, 0.6]], 'dark', 8);
  // The engines: one huge, taken from something larger, and two small ones
  const pod = loft([[-7.6, 0.75], [-6.8, 0.98], [-3.4, 1.05], [-1.9, 0.82], [-0.9, 0.4]].map(([x, r]) => [x, disk(1, 8, PI / 8).map(([a, b]) => [2.45 + a * r, b * r])]), 'dark', { cap: 'rust' });
  for (let k = 0; k < 8; k++) plate(pod, k, -7.5, -1.1, 1, (x) => (x > -3.3 ? 'ochre' : pick(['hull', 'dark', 'bare', 'rust'])), { ...big, fill: 0.9 });
  for (const x of [-6.3, -5.6, -4.9]) tube([x, 2.45, 0], [x + 0.28, 2.45, 0], [[0, 1.1], [0.2, 1.2], [0.8, 1.2], [1, 1.1]], 'rust', 8);
  // Its engine runs too hot, and the plates over it are gone: that is where to shoot
  tube([-6.02, 2.45, 0.12], [-4.88, 2.45, 0.12], [[0, 1.0], [1, 1.0]], 'ember', 16); for (const x of [-5.98, -5.28]) for (let i = 0; i < 3; i++) tube([x + 0.02 + i * 0.13, 2.45, 0.1], [x + 0.08 + i * 0.13, 2.45, 0.1], [[0, 1.06], [1, 1.06]], 'gun', 16);
  const nozzle = (x, y, r) => { tube([x, y, 0], [x - 1.1 * r, y, 0], [[0, r * 0.75], [0.35, r * 0.95], [0.9, r * 1.08], [1, r]], 'gun', 20, 'pit'); tube([x - 1.1 * r + 0.02, y, 0], [x - 1.1 * r - 0.03, y, 0], [[0, r * 0.84], [1, r * 0.8]], 'fire', 20); };
  nozzle(-7.5, 2.45, 0.86); nozzle(-6.2, -0.42, 0.4); nozzle(-6.2, 0.42, 0.4);
  for (const x of [-3.0, -2.2]) block(world(x, 1.5, 0.05, 0), rect(0.4, 1.6), 0.4, 'dark', 0.06);
  // A bridge that hangs off the right side
  const br = loft([[-1.9, prof(0.5, 0.75, 0.4, 0, -0.25)], [-0.9, prof(0.62, 1.0, 0.5, 0, -0.3)], [0.2, prof(0.5, 0.75, 0.4, 0, -0.2)], [0.75, prof(0.3, 0.45, 0.25, 0.02, -0.1)]].map(([x, p]) => [x, p.map(([y, z]) => [y - 1.75, z])]), 'hull');
  for (const k of [0, 1, 7, 6]) plate(br, k, -1.8, 0.3, 1, ['rust', 'hull', 'ochre'], { ...big, long: [0.3, 0.7], fill: 0.85 });
  for (const y of [-1.98, -1.75, -1.52]) block(frame([0.48, y, 0.68], [1, 0, -0.55], [0, 1, 0]), rect(0.3, 0.17), 0.05, 'window', 0.006);
  tube([-1.3, -1.9, 0.9], [-2.6, -2.5, 1.6], [[0, 0.04], [1, 0.015]], 'gun', 6); tube([-1.5, -1.6, 0.9], [-2.2, -1.75, 2.0], [[0, 0.04], [1, 0.015]], 'gun', 6);
  // Spines along the back, guns, and amber lamps
  for (let i = 0; i < 6; i++) { const x = -2.6 + i * 0.62; block(frame([x, 0.55, 0.92], [1, 0, 0], [0, 0.25, 1]), [[0.25, 0], [-0.25, 0], [-0.55, 0.55 - i * 0.05]], 0.06, 'bone', 0.015); }
  turret(world(1.2, 0.05, 0.95), 0.75, { barrels: 2, key: 'rust' }); turret(world(-1.3, -0.15, 1.05), 0.8, { barrels: 1, key: 'gun', aim: -0.5 }); turret(world(-4.6, 0, 0.55), 0.5, { barrels: 2, aim: 0.7, key: 'rust' });
  turret(world(3.4, 2.1, 0.55), 0.42, { barrels: 2, aim: 0.2 });
  for (const [x, y, z] of [[3.75, 0.25, 0.4], [3.75, -0.25, 0.4], [-0.9, 2.45, 0.5], [2.2, 0.55, 0.82], [2.2, -0.55, 0.82], [-3.0, 0.9, 0.6]]) block(world(x, y, z), rect(0.14, 0.1), 0.05, 'window', 0.01);
  return [done('raider')];
}

// ---------------------------------------------------------------- the sentinel: from the same yard as the Cinder, and still on duty
// A ring that is open ahead, the same on both sides. Its eye looks out of the gap, and its heat goes out behind.
function sentinel() {
  reseed(5);
  const ringPart = (a0, a1, r0, r1, k = 5) => { const q = []; for (let j = 0; j <= k; j++) q.push([cos(a0 + ((a1 - a0) * j) / k) * r1, sin(a0 + ((a1 - a0) * j) / k) * r1]); for (let j = k; j >= 0; j--) q.push([cos(a0 + ((a1 - a0) * j) / k) * r0, sin(a0 + ((a1 - a0) * j) / k) * r0]); return q; };
  const at = (r, a, z, t = 0) => world(cos(a) * r, sin(a) * r, z, a + t);
  both((s) => {
    const A = (v) => s * v, N = 9, from = 0.42, step = (PI - from) / N;
    for (let i = 0; i < N; i++) {
      const a0 = from + i * step, a1 = a0 + step, mid = (a0 + a1) / 2, big = i % 3 === 1, r1 = big ? 5.0 : 4.75, r0 = big ? 3.35 : 3.5;
      block(world(0, 0, -0.55), ringPart(A(a0), A(a1), 3.6, 4.6), 0.75, 'graydark', 0.05, 0.99);
      block(world(0, 0, 0.2), ringPart(A(a0 + 0.02), A(a1 - 0.02), 4.12, r1), 0.22 + (big ? 0.12 : 0), big ? 'bone' : 'gray', 0.06, 0.985);
      block(world(0, 0, 0.2), ringPart(A(a0 + 0.02), A(a1 - 0.02), r0, 4.02), 0.16 + (big ? 0.18 : 0), 'gray', 0.05, 0.985);
      block(world(0, 0, -0.3), ringPart(A(a0 + 0.07), A(a1 - 0.07), 4.7, r1 + 0.16), 0.36, 'graydark', 0.05, 0.99);
      if (big) { const f = at(4.55, A(mid), 0.54); block(f, rect(0.34, 0.7, 0.06), 0.1, 'graydark', 0.03); for (const d of [-0.2, 0, 0.2]) block(shift(f, 0, d, 0.1), rect(0.24, 0.07), 0.04, 'pit', 0.004); turret(shift(at(3.72, A(mid), 0.54, -s * mid + s * 0.0), 0, 0, 0), 0.5, { barrels: 2, key: 'gray', aim: 0 }); }
      else for (let q = 0; q < 3; q++) if (rnd() < 0.75) block(at(between(4.25, 4.55), A(mid + (q - 1) * step * 0.28), 0.42), rect(between(0.14, 0.36), between(0.1, 0.22), 0.03), between(0.04, 0.1), pick(['graydark', 'gray', 'gun']), 0.012);
      block(at(4.07, A(mid), 0.12), rect(0.08, step * 3.4), 0.1, 'pit', 0.004);
    }
    // The two tips at the gap: jaws, with a bright edge of bone
    const c = cos(from), q = sin(from) * s, tip = [[3.25 * c, 3.25 * q], [4.85 * c, 4.85 * q], [6.0, s * 1.3], [6.25, s * 0.9], [4.6, s * 0.95]];
    block(world(0, 0, -0.45), tip, 0.75, 'graydark', 0.08, 0.98); block(world(0, 0, 0.3), tip, 0.2, 'bone', 0.1, 0.9); block(world(4.75, s * 1.45, 0.5, -0.35 * s), rect(0.9, 0.16), 0.05, 'pit', 0.01);
    // Struts that hold the middle
    for (const a of [0.95, 2.15]) { const u = A(a); tube([cos(u) * 1.2, sin(u) * 1.2, -0.05], [cos(u) * 3.7, sin(u) * 3.7, -0.05], [[0, 0.3], [0.3, 0.2], [0.7, 0.2], [1, 0.34]], 'gun', 10); block(at(2.45, u, 0.1), rect(1.5, 0.42, 0.08), 0.14, 'gray', 0.04); for (const d of [-0.4, 0, 0.4]) block(shift(at(2.45, u, 0.24), d, 0), rect(0.12, 0.3), 0.04, 'graydark', 0.01); }
    // Where its heat goes out, behind: the place to shoot
    for (let i = 0; i < 3; i++) block(at(1.78 + i * 0.36, PI, 0.0), [[-0.1, 0.06 * s], [0.1, 0.06 * s], [0.1, (0.85 - i * 0.12) * s], [-0.1, (0.85 - i * 0.12) * s]], 0.4, 'hot', 0.01);
    block(world(-2.15, s * 1.02, -0.3), rect(1.35, 0.3, 0.08), 0.85, 'gray', 0.06); block(world(-2.15, 0, 0), rect(1.3, 0.1), 0.45, 'graydark', 0.02);
  });
  // The middle, with the eye towards the gap
  tube([0, 0, -0.9], [0, 0, 0.35], [[0, 0.8], [0.3, 1.6], [0.85, 1.72], [1, 1.55]], 'graydark', 20);
  for (let i = 0; i < 10; i++) { const a = ((i + 0.5) / 10) * 2 * PI; block(world(0, 0, 0.33), ringPart(a - 0.29, a + 0.29, 0.98, 1.62, 3), 0.2, i === 2 || i === 7 ? 'bone' : 'gray', 0.05, 0.98); }
  tube([0, 0, 0.3], [0, 0, 0.62], [[0, 0.98], [0.6, 0.95], [1, 0.8]], 'graydark', 20); tube([0, 0, 0.6], [0, 0, 0.72], [[0, 0.7], [1, 0.62]], 'pit', 20);
  ball(32, 20, () => 0.44, 'pale', [0.12, 0, 0.52]);
  both((s) => block(world(0.1, s * 0.52, 0.64), [[-0.55, -0.38 * s], [0.62, -0.38 * s], [0.4, 0.26 * s], [-0.4, 0.26 * s]], 0.4, 'gray', 0.05)); // lids
  tube([1.5, 0, 0.0], [3.9, 0, 0.0], [[0, 0.34], [0.35, 0.34], [0.36, 0.2], [0.85, 0.17], [0.86, 0.25], [1, 0.22]], 'gun', 14, 'pit'); for (const x of [1.75, 2.0, 2.25]) tube([x, 0, 0], [x + 0.12, 0, 0], [[0, 0.4], [1, 0.4]], 'graydark', 14);
  return [done('sentinel')];
}

// ---------------------------------------------------------------- the leviathan: it eats ships, and wears them
// Its parts are apart, each with its joint at 0, so that the game can bend it. A segment is 3 long.
const HEART = 1;
function segment(i) {
  reseed(300 + i * 7);
  const r = 1.55, body = (x) => { const k = 1 - 0.1 * (x / 1.6) ** 2; return [r * 1.12 * k, r * 0.72 * k, 0]; };
  sheet(40, 24, (u, v) => { const a = u * 2 * PI, x = 1.9 - v * 3.8, q = max(0.05, 1 - (abs(x) / 1.95) ** 6 * 0.5), w = 1 + 0.035 * sin(x * 9) + 0.05 * clouds(x, a * 2, i, 3), [ry, rz] = body(x); return [x, sin(a) * ry * q * w, cos(a) * rz * q * w]; }, 'flesh', { closed: true, from: (u, v) => [1.9 - v * 3.8, 0, 0] });
  // Legs like oars, swept back
  both((s) => { const o = [0.35, s * 1.45, -0.25], sw = between(-0.15, 0.15); horn([o, [0.45, s * 2.35, 0.1], [-0.15 + sw, s * 3.25, -0.1], [-1.5 + sw, s * 3.95, -0.4]], (t) => 0.27 * (1 - t) ** 0.7 + 0.015, 'shelldark', { flat: 0.7, bumps: 0.06 }); horn([[0.55, s * 2.0, 0.28], [0.5, s * 2.4, 0.36], [0.2, s * 2.95, 0.22], [-0.2, s * 3.25, 0.05]], (t) => 0.23 * sin(PI * min(1, t * 0.9 + 0.1)) + 0.02, 'shell', { flat: 0.5, n: 10, m: 14 }); });
  // Light in the gaps
  both((s) => { for (let k = 0; k < 5; k++) { const x = 1.1 - k * 0.5, a = 1.02; ball(8, 6, () => 0.1 - k * 0.008, 'ember', [x, s * sin(a) * r * 1.16, cos(a) * r * 0.78]); } });
  const o = { point: 0.35, lift: 0.3, thick: 0.17 };
  both((s) => { scute(body, 1.35, -1.5, s * 0.95, s * 1.62, 'shelldark', { ...o, lift: 0.36, keel: 0.05, ridges: 2 }); });
  both((s) => { scute(body, 1.45, -1.65, s * 0.4, s * 0.98, 'shell', { ...o, lift: 0.34, ridges: 2, keel: 0.12 }); });
  // One of them has lost the plate over its heart: the weak spot
  if (i === HEART) { both((s) => scute(body, 1.5, -1.8, s * 0.32, s * 0.62, 'shell', { ...o, lift: 0.4, thick: 0.24, ridges: 1, n: 14 })); ball(40, 24, (d) => 0.86 * (1 + 0.14 * clouds(d[0] * 2, d[1] * 2, d[2] * 2, 3)) / hypot(d[0] / 1.35, d[1] / 0.85, d[2] / 0.75), 'belly', [-0.1, 0, 1.0]); for (let k = 0; k < 4; k++) both((s) => horn([[1.0 - k * 0.66, s * 0.95, 1.2], [0.95 - k * 0.66, s * 0.5, 1.72], [0.8 - k * 0.66, s * 0.1, 1.66]], (t) => 0.1 * (1 - t) + 0.01, 'tooth', { n: 8, m: 10 })); return done(`leviathan-body${i}`); }
  scute(body, 1.6, -1.95, -0.5, 0.5, 'shell', { ...o, lift: 0.46, thick: 0.24, keel: 0.3, ridges: 3, point: -0.35 });
  horn([[0.1, 0, r * 0.72 + 0.35], [-0.6, 0, r * 0.72 + 0.9], [-1.5, 0, r * 0.72 + 1.15]], (t) => 0.24 * (1 - t) + 0.01, 'tooth', { flat: 1.2, n: 10, m: 12 });
  // It has eaten a ship: a plate of the hull is stuck in its shell
  if (i === 2) { const s = 1, f = frame([-0.3, s * 1.05, 1.32], [1, 0.3 * s, -0.1], [0, 1, -0.75 * s]); block(f, [[-0.75, -0.32], [0.5, -0.4], [0.85, 0.1], [0.3, 0.36], [-0.6, 0.3]], 0.09, 'red', 0.02); tube(add3(f.o, [-0.2, 0, 0]), add3(f.o, [-1.0, 0.5 * s, 0.6]), [[0, 0.045], [1, 0.03]], 'gun', 6); }
  return done(`leviathan-body${i}`);
}
function head() {
  reseed(911);
  const body = (x) => { const t = (x + 2) / 5.6, w = max(0.04, sin(PI * (0.3 + 0.62 * min(1, max(0, t)))) ** 0.8); return [2.25 * w, 1.35 * w, 0]; };
  sheet(48, 30, (u, v) => { const a = u * 2 * PI, x = 3.2 - v * 5.4, q = 1 - 0.55 * max(0, v - 0.85) / 0.15, [ry, rz] = body(x), w = 1 + 0.05 * clouds(x, a * 2, 4, 3); return [x, sin(a) * ry * w * q, cos(a) * rz * w * q]; }, (u, v) => (v < 0.13 ? 'gum' : 'flesh'), { closed: true, from: (u, v) => [3.1 - v * 5.2, 0, 0] });
  ball(24, 14, () => 0.62, 'belly', [2.75, 0, 0]); // its throat, still warm
  // Four jaws: two great ones that close like shears, and two thin ones inside
  both((s) => {
    const jaw = [[1.0, s * 1.75, -0.1], [2.8, s * 2.75, 0.05], [4.9, s * 2.55, 0.1], [6.5, s * 1.35, 0], [7.2, s * 0.15, -0.1]], t0 = (t) => 0.62 * (1 - t) ** 0.75 * (1 + 0.25 * sin(t * PI)) + 0.02;
    horn(jaw, t0, 'shell', { flat: 0.62, m: 44, n: 18, bumps: 0.03 });
    for (let k = 0; k < 9; k++) { const t = 0.3 + k * 0.072, p = curve(jaw, t), q = curve(jaw, t + 0.01), d = unit(sub(q, p)), n = [d[1] * s, -d[0] * s, 0], l = (k % 2 ? 0.55 : 0.95) * (1.25 - t * 0.7), b = add3(p, mul3(n, t0(t) * 0.7)); horn([b, add3(b, add3(mul3(n, l * 0.6), mul3(d, 0.05))), add3(b, add3(mul3(n, l), mul3(d, -0.18)))], (z) => 0.17 * (1 - z) * (1.2 - t * 0.6) + 0.006, 'tooth', { n: 8, m: 8 }); }
    horn([[2.4, s * 0.75, -0.35], [3.6, s * 1.25, -0.3], [4.5, s * 1.0, -0.3], [5.1, s * 0.3, -0.3]], (t) => 0.24 * (1 - t) ** 0.8 + 0.01, 'shelldark', { flat: 0.7 });
    for (let k = 0; k < 6; k++) { const a = 0.35 + k * 0.24; horn([[2.75, s * a * 0.62, 0.35 - a * 0.3], [3.3, s * a * 0.7, 0.4 - a * 0.3], [3.7, s * a * 0.55, 0.2 - a * 0.3]], (t) => 0.09 * (1 - t) + 0.005, 'tooth', { n: 7, m: 7 }); }
    // Eyes in a row, small for its size
    for (const [x, y, z, r] of [[1.75, 1.32, 0.86, 0.17], [1.3, 1.62, 0.8, 0.13], [0.88, 1.84, 0.72, 0.1], [2.05, 0.98, 0.88, 0.09]]) { ball(14, 8, () => r * 1.45, 'shelldark', [x - 0.05, s * y, z - 0.09]); ball(14, 8, () => r, 'pale', [x, s * y, z]); }
    // Horns that sweep back over the neck
    horn([[-0.2, s * 1.55, 0.9], [-1.4, s * 2.5, 1.2], [-2.9, s * 2.75, 1.1], [-4.1, s * 2.35, 0.8]], (t) => 0.36 * (1 - t) ** 0.8 + 0.01, 'shell', { bumps: 0.06, m: 36 });
    horn([[0.4, s * 1.95, 0.4], [-0.6, s * 2.9, 0.4], [-1.9, s * 3.2, 0.2]], (t) => 0.25 * (1 - t) ** 0.8 + 0.01, 'shelldark', { bumps: 0.06 });
    scute(body, 1.2, -1.6, s * 0.75, s * 1.55, 'shelldark', { lift: 0.3, thick: 0.2, keel: 0.1, ridges: 2, point: 0.3 });
    scute(body, 2.7, -0.9, s * 0.2, s * 0.8, 'shell', { lift: 0.3, thick: 0.2, keel: 0.15, ridges: 2, point: 0.35 });
  });
  scute(body, 2.95, -2.1, -0.36, 0.36, 'shell', { lift: 0.42, thick: 0.28, keel: 0.35, ridges: 3, point: -0.4 });
  for (let k = 0; k < 4; k++) horn([[1.6 - k * 0.8, 0, 1.45 + k * 0.1], [1.2 - k * 0.8, 0, 1.9 + k * 0.12], [0.5 - k * 0.85, 0, 2.05 + k * 0.14]], (t) => 0.17 * (1 - t) + 0.008, 'tooth', { n: 8, m: 9 });
  return done('leviathan-head');
}
function tail() {
  reseed(404);
  const body = (x) => { const t = min(1, max(0, (1.9 - x) / 8.4)), w = (1 - t) ** 0.8 * 0.98 + 0.03; return [1.7 * w, 1.1 * w, 0]; };
  sheet(32, 40, (u, v) => { const a = u * 2 * PI, x = 1.9 - v * 8.2, [ry, rz] = body(x), w = 1 + 0.04 * sin(x * 7); return [x, sin(a) * ry * w, cos(a) * rz * w]; }, 'flesh', { closed: true, from: (u, v) => [1.9 - v * 8.2, 0, 0] });
  for (let k = 0; k < 5; k++) { const x = 1.5 - k * 1.35, z = 1 - k * 0.12; both((s) => scute(body, x - 0.1, x - 1.6 * z, s * 0.5, s * 1.45, 'shelldark', { lift: 0.26 * z, thick: 0.14 * z, ridges: 2, point: 0.35, n: 18, m: 12 })); scute(body, x, x - 1.9 * z, -0.6, 0.6, 'shell', { lift: 0.32 * z, thick: 0.18 * z, keel: 0.22 * z, point: -0.35, n: 20, m: 12 }); both((s) => { ball(8, 6, () => 0.08 * z, 'ember', [x - 0.6, s * body(x - 0.6)[0] * 1.02, body(x - 0.6)[1] * 0.3]); if (k < 4) horn([[x - 0.4, s * body(x)[0] * 0.8, 0], [x - 0.9, s * (body(x)[0] + 0.9 * z), 0.1], [x - 2.1, s * (body(x)[0] + 1.3 * z), -0.1]], (t) => 0.17 * z * (1 - t) + 0.01, 'shelldark', { flat: 0.7, n: 9, m: 14 }); }); }
  // A fork at its end
  both((s) => horn([[-4.8, s * 0.12, 0], [-6.2, s * 0.8, 0.1], [-7.6, s * 1.6, 0.1], [-9.3, s * 1.7, 0]], (t) => 0.3 * (1 - t) ** 0.7 + 0.01, 'shell', { flat: 0.6, bumps: 0.05, m: 34 }));
  return done('leviathan-tail');
}
function leviathan() { return [head(), ...[...Array(4).keys()].map(segment), tail()]; }

// ---------------------------------------------------------------- the tick: its young. It holds on to a hull and drills
const tick = (fed) => () => {
  reseed(66);
  const fat = fed ? 1.18 : 0.94, body = (x) => { const t = min(1, max(0, (x + 2.1) / 3.4)), w = max(0.02, sin(PI * (0.004 + 0.955 * t)) ** 0.6); return [1.35 * w * (1.15 - 0.35 * t) * fat, 0.85 * w * fat, 0]; };
  sheet(40, 26, (u, v) => { const a = u * 2 * PI, x = 1.3 - v * 3.4, [ry, rz] = body(x); return [x, sin(a) * ry, cos(a) * rz]; }, fed ? 'belly' : 'flesh', { closed: true, from: (u, v) => [1.3 - v * 3.4, 0, 0] });
  both((s) => { [[0.9, 0.9, 2.3, 2.1, 0.8], [0.35, 0.3, 2.6, 0.7, 3.0], [-0.35, -0.7, 2.5, -1.7, 2.9], [-1.0, -1.6, 2.1, -3.1, 2.2]].forEach(([x, kx, ky, fx, fy], i) => { if (i === 0) { horn([[0.9, s * 0.7, 0], [1.9, s * 1.75, 0.45], [2.9, s * 1.5, 0.2], [3.6, s * 0.65, -0.1]], (t) => 0.27 * (1 - t) ** 0.7 + 0.01, 'shell', { flat: 0.75, bumps: 0.05 }); return; } horn([[x, s * 0.9, 0], [(x + kx) / 2, s * (ky * 0.72), 0.75], [kx, s * ky, 0.65], [fx, s * (fy + 0.4), -0.8]], (t) => 0.21 * (1 - t) ** 0.6 + 0.02, 'shelldark', { flat: 0.85, bumps: 0.06 }); ball(12, 8, () => 0.22, 'shell', [kx, s * ky * 0.96, 0.68]); }); });
  // The drill: rings of teeth around a hot throat
  tube([1.1, 0, -0.05], [2.1, 0, -0.1], [[0, 0.5], [0.5, 0.42], [1, 0.34]], 'gum', 18, fed ? 'hot' : 'pit');
  for (let k = 0; k < 11; k++) { const a = (k / 11) * 2 * PI, y = cos(a), z = sin(a); horn([[1.8, y * 0.4, z * 0.4 - 0.1], [2.3, y * 0.46, z * 0.46 - 0.1], [2.85, y * 0.14, z * 0.14 - 0.1]], (t) => 0.1 * (1 - t) + 0.006, 'tooth', { n: 7, m: 8 }); }
  for (let k = 3; k >= 0; k--) { const x = 1.05 - k * 0.72; both((s) => scute(body, x, x - 1.0, s * 0.62, s * 1.4, 'shelldark', { lift: 0.2, thick: 0.13, ridges: 2, point: 0.3, n: 18, m: 12 })); both((s) => scute(body, x + 0.1, x - 1.1, s * (fed ? 0.3 : 0.05), s * 0.82, 'shell', { lift: 0.24, thick: 0.17, keel: 0.1, ridges: 2, point: 0.2, taper: 0.1, n: 18, m: 14 })); }
  both((s) => { for (const [x, y, z, r] of [[1.12, 0.42, 0.5, 0.1], [1.0, 0.62, 0.42, 0.07], [1.22, 0.2, 0.52, 0.06]]) ball(12, 8, () => r, 'pale', [x, s * y, z]); });
  return [done(fed ? 'tick-fed' : 'tick')];
};

// ---------------------------------------------------------------- stone, and the thing that hides in it
const stone = (n, r, [a, b, c]) => (d) => {
  const [x, y, z] = [d[0] * 1.3 + n * 9, d[1] * 1.3 + n * 4, d[2] * 1.3];
  let h = 1 + 0.32 * clouds(x, y, z, 6) + 0.1 * abs(noise3(x * 2.3, y * 2.3, z * 2.3)) + 0.02 * clouds(x * 9, y * 9, z * 9, 3);
  for (let i = 0; i < 16; i++) { const t = i * 2.4 + n, zz = 1 - (2 * (i + 0.5)) / 16, q = Math.sqrt(1 - zz * zz), k = 0.12 + 0.22 * abs(sin(i * 7.7 + n)), e = hypot(d[0] - q * cos(t), d[1] - q * sin(t), d[2] - zz) / k; if (e < 1.35) h += k * (e < 1 ? -0.5 * (1 - e ** 3) + 0.13 : 0.13 * (1 - (e - 1) / 0.35)); }
  return (r * h) / hypot(d[0] / a, d[1] / b, d[2] / c);
};
const asteroid = (n, r, s) => () => { reseed(n); ball(220, 120, stone(n, r, s), 'rock'); return [done(`asteroid${n}`)]; };
const maw = (awake) => () => {
  reseed(13);
  const base = stone(4, 2.6, [1.35, 1, 0.9]);
  const eyes = () => [[-1.05, 1.75, 0.2], [-0.6, 1.95, 0.14], [1.4, -1.6, 0.18], [1.85, -1.35, 0.12], [-1.45, 1.5, 0.11]].map(([x, y, r]) => { const d = unit([x / 1.35, y, 1.1]); return [mul3(d, base(d)), r]; });
  // A crooked mouth, long along x, seen from above
  const lip = (x, y) => { const yy = y - 0.12 * sin(x * 3) - 0.05 * sin(x * 9); return hypot(x / 0.8, yy / 0.4); };
  const deep = (d) => (d[2] > 0 ? max(0, min(1, (1.0 - lip(d[0], d[1])) / 0.35)) : 0);
  if (!awake) { // Closed: a crooked seam, and lids over the eyes
    ball(260, 170, (d) => { const yy = abs(d[1] - 0.12 * sin(d[0] * 3) - 0.05 * sin(d[0] * 9)), k = d[2] > 0 ? max(0, 1 - (abs(d[0]) / 0.82) ** 4) : 0; return base(d) * (1 + k * (0.05 * Math.exp(-(((yy - 0.09) / 0.05) ** 2)) - 0.1 * Math.exp(-((yy / 0.022) ** 2)))); }, 'rock');
    for (const [p, r] of eyes()) ball(16, 10, () => r * 1.45, 'rock', mul3(p, 0.985));
    return [done('maw-asleep')];
  }
  ball(260, 170, (d) => { const m = deep(d), e = d[2] > 0 ? lip(d[0], d[1]) : 9; return base(d) * (1 - 0.6 * m * m * (3 - 2 * m)) * (1 + (e > 0.95 && e < 1.35 ? 0.07 * (1 - abs(e - 1.12) / 0.2) : 0)); }, (d) => { const m = deep(d); return m > 0.97 && lip(d[0], d[1]) < 0.42 ? 'belly' : m > 0.12 ? 'gum' : 'rock'; });
  const edge = (a, k = 1) => { const x = cos(a) * 0.8 * k, y = sin(a) * 0.4 * k + 0.12 * sin(cos(a) * 0.8 * k * 3), z = Math.sqrt(max(0.02, 1 - x * x - y * y)); return [x, y, z]; };
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 30; i++) { const a = (i / 30) * 2 * PI + ring * 0.1, d = edge(a, ring ? 0.8 : 0.98), p = mul3(d, base(d) * (ring ? 0.72 : 0.97)), c = [p[0] * 0.8, p[1] * 0.1, p[2]], n = unit(sub(c, p)), l = (ring ? 0.6 : 0.85) * between(0.65, 1.15) * (0.55 + 0.45 * abs(sin(a))); horn([p, add3(p, add3(mul3(n, l * 0.45), [0, 0, 0.32 * l])), add3(p, add3(mul3(n, l), [0, 0, 0.22 * l]))], (t) => 0.13 * (1 - t) + 0.006, 'tooth', { n: 8, m: 8 }); }
  // Arms that feel around for something to pull in
  [[2.95, 1.0, 1], [2.5, 0.8, -1], [0.25, 1.1, 1], [5.9, 0.9, -1], [4.4, 0.75, 1], [1.35, 0.8, -1]].forEach(([a, l, bend]) => { const d = edge(a, 0.85), p = mul3(d, base(d) * 0.75), o = unit([cos(a) * 1.2, sin(a), 0]), q = [-o[1] * bend, o[0] * bend, 0], at = (r, s, z) => add3([p[0], p[1], z], add3(mul3(o, r * l), mul3(q, s * l))), z = p[2], line = [at(0, 0, z), at(0.7, 0.1, z + 0.75), at(1.9, 0.6, z + 0.5), at(2.9, 0.4, 0.5), at(3.5, -0.4, 0.2), at(3.3, -1.0, 0.3)], th = (t) => 0.25 * l * (1 - t) ** 0.8 + 0.025; horn(line, th, 'flesh', { m: 60, n: 14, bumps: 0.05 }); for (let k = 1; k < 13; k++) { const t = k / 13.5, c = curve(line, t); ball(8, 6, () => th(t) * 0.4, 'gum', add3(c, [0, 0, th(t) * 0.88])); } });
  for (const [p, r] of eyes()) { ball(16, 10, () => r * 1.5, 'flesh', mul3(p, 0.985)); ball(16, 10, () => r, 'pale', mul3(p, 1.03)); }
  return [done('maw')];
};

// ---------------------------------------------------------------- the nest: a knot of old shell that ticks grow in, with five sacs around it
// The sacs are in the game at 0, 72, 144 ... degrees, `SAC_OFF` of live/bosses.blood from the middle. `nest` has them whole, and `nest-torn` broken open: the game cuts from one to the other.
const nest = (torn) => () => {
  reseed(29);
  const body = stone(7, 2.35, [1, 1, 0.62]), OFF = 3.15;
  ball(200, 110, (d) => body(d) * (1 + 0.05 * sin(Math.atan2(d[1], d[0]) * 5 + PI)), 'flesh');
  // Roots that hold it together, from one sac to the next and over the middle
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI + 0.31, b = a + between(1.5, 2.3), r = between(2.5, 3.3); horn([[cos(a) * r, sin(a) * r, 0.1], [cos(a) * r * 0.62, sin(a) * r * 0.62, 1.5], [cos((a + b) / 2) * 0.9, sin((a + b) / 2) * 0.9, 1.9], [cos(b) * r * 0.6, sin(b) * r * 0.6, 1.5], [cos(b) * r, sin(b) * r, 0]], (t) => 0.2 * (0.55 + 0.45 * sin(t * PI)) + 0.02, i % 2 ? 'shell' : 'shelldark', { m: 46, n: 12, bumps: 0.07 }); }
  // Plates of shell over the middle, like petals that point outwards
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 5; i++) { const a = ((i + 0.5 + ring * 0.5) / 5) * 2 * PI, l = ring ? 1.5 : 2.5, z = ring ? 2.05 : 1.55, f = world(cos(a) * 0.35, sin(a) * 0.35, z, a); sheet(20, 14, (u, v) => { const w = 0.72 * (ring ? 0.8 : 1) * sin(PI * (0.12 + 0.86 * v)) ** 0.7, y = (u - 0.5) * 2 * w; return add3(add3(f.o, mul3(f.u, v * l)), add3(mul3(f.v, y), [0, 0, -0.5 * v * v * l * 0.45 + 0.2 * (1 - (y / (w + 0.01)) ** 2) + 0.03 * sin(u * 22)])); }, ring ? 'shell' : 'shelldark', { from: () => [f.o[0] * 3, f.o[1] * 3, 0] }); }
  ball(24, 14, () => 0.42, torn ? 'belly' : 'shelldark', [0, 0, 2.05]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 2 * PI, at = [cos(a) * OFF, sin(a) * OFF, 0.35], out = (r, t, z) => [at[0] + cos(a + t) * r, at[1] + sin(a + t) * r, z];
    // A cup of shell, that the sac sits in, with claws around it
    for (let k = 0; k < 7; k++) { const t = (k / 7) * 2 * PI + 0.3; horn([out(1.1, t, -0.3), out(1.5, t, 0.35), out(torn ? 1.75 : 1.38, t, 1.0), out(torn ? 1.9 : 0.95, t + 0.12, 1.45)], (v) => 0.2 * (1 - v) ** 0.7 + 0.012, k % 2 ? 'shell' : 'shelldark', { n: 10, m: 20, bumps: 0.06 }); }
    if (!torn) { ball(48, 30, (d) => 1.2 * (1 + 0.1 * clouds(d[0] * 2 + i * 5, d[1] * 2, d[2] * 2, 3)), 'belly', at); for (let k = 0; k < 4; k++) { const t = (k / 4) * PI + i; horn([out(1.2, t, 0.5), out(0.55, t + 0.4, 1.52), out(-0.55, t + 0.2, 1.52), out(-1.2, t, 0.5)], () => 0.05, 'flesh', { n: 7, m: 20 }); } }
    else { ball(40, 24, (d) => (d[2] > 0.15 ? 0.55 : 1.15) * (1 + 0.12 * clouds(d[0] * 3 + i, d[1] * 3, d[2] * 3, 3)), 'gum', at); for (let k = 0; k < 6; k++) { const t = between(0, 6.2); horn([out(0.9, t, 0.7), out(1.35, t + 0.2, 1.0), out(between(1.6, 2.3), t + 0.5, 0.6)], (v) => 0.12 * (1 - v) + 0.01, 'gum', { n: 7, m: 12 }); } }
  }
  // Long thin legs of old ones that never left, all around between the sacs
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const a = ((i + 0.5) / 5) * 2 * PI + s * 0.13, p = (r, t, z) => [cos(a + t * s) * r, sin(a + t * s) * r, z]; horn([p(2.1, 0, 0.3), p(3.2, 0.1, 0.9), p(4.1, 0.16, 0.5), p(4.9, 0.02, -0.4)], (t) => 0.22 * (1 - t) ** 0.7 + 0.015, 'shelldark', { bumps: 0.06, m: 26 }); }
  return [done(torn ? 'nest-torn' : 'nest')];
};

// ---------------------------------------------------------------- the mine: the smallest of the sentinels
function mine() {
  reseed(31);
  ball(40, 24, () => 1, 'graydark');
  for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * PI, b = a + (2 * PI) / 8 - 0.08; for (const [z0, z1, key] of [[0.95, 0.42, k % 4 === 1 ? 'bone' : 'gray'], [0.36, -0.1, 'gray']]) { const P = (t, z, r) => [cos(t) * Math.sqrt(1 - z * z) * r, sin(t) * Math.sqrt(1 - z * z) * r, z * r], m = (a + b) / 2, zm = (z0 + z1) / 2, f = frame(P(m, zm, 0.98), [-sin(m), cos(m), 0], sub(P(m, z0, 1), P(m, z1, 1))), w = (z) => Math.sqrt(1 - z * z) * 0.35, h = hypot(...sub(P(m, z0, 1), P(m, z1, 1))) / 2; block(f, [[-w(z1), -h], [w(z1), -h], [w(z0), h], [-w(z0), h]], 0.09, key, 0.03); } }
  for (let i = 0; i < 8; i++) { const a = ((i + 0.0) / 8) * 2 * PI, d = [cos(a), sin(a), 0], long = i % 2 === 0; tube(mul3(d, 0.95), mul3(d, long ? 2.0 : 1.5), [[0, 0.24], [0.16, 0.24], [0.17, 0.13], [0.62, 0.12], [0.63, 0.2], [0.8, 0.2], [1, 0.03]], long ? 'bone' : 'gun', 8); }
  for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * 2 * PI, d = unit([cos(a), sin(a), 0.75]); tube(mul3(d, 0.95), mul3(d, 1.45), [[0, 0.14], [0.2, 0.14], [0.21, 0.08], [1, 0.015]], 'gun', 8); }
  for (let i = 0; i < 16; i++) block(world(cos(((i + 0.5) / 16) * 2 * PI) * 1.06, sin(((i + 0.5) / 16) * 2 * PI) * 1.06, 0.0, ((i + 0.5) / 16) * 2 * PI), rect(0.1, 0.16), 0.16, 'ember', 0.01);
  tube([0, 0, 0.9], [0, 0, 1.12], [[0, 0.5], [0.7, 0.46], [1, 0.36]], 'graydark', 16); ball(24, 14, () => 0.25, 'pale', [0, 0, 1.06]);
  return [done('mine')];
}

// ---------------------------------------------------------------- relics: parts of the old fleet, still warm. All of them sit in the same clamp, and the one large shape in it says which one it is
const relic = (n) => () => {
  reseed(70 + n);
  // The clamp: a ring of dark steel with four jaws, two in the red and two in the bone of the fleet
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI; block(world(cos(a) * 1.72, sin(a) * 1.72, -0.2, a), rect(0.36, 0.5), 0.3, i % 6 === 3 ? 'bare' : 'dark', 0.05); }
  for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * 2 * PI, f = world(cos(a) * 1.78, sin(a) * 1.78, 0.08, a); block(f, [[-0.62, -0.26], [0.2, -0.46], [0.46, -0.3], [0.46, 0.3], [0.2, 0.46], [-0.62, 0.26]], 0.3, i % 2 ? 'red' : 'bone', 0.05); block(shift(f, 0.08, 0, 0.3), rect(0.26, 0.3, 0.05), 0.07, 'gun', 0.02); }
  tube([0, 0, -0.35], [0, 0, 0.02], [[0, 1.5], [1, 1.5]], 'pit', 28);
  if (n === 1) { // Burning trail: a nozzle, with the fire still in it
    tube([0, 0, 0], [0, 0, 1.0], [[0, 0.8], [0.35, 0.86], [1, 1.24]], 'gun', 28, 'pit');
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * PI; block(world(cos(a) * 1.16, sin(a) * 1.16, 0.98, a), rect(0.22, 0.34), 0.14, i % 2 ? 'bare' : 'dark', 0.03); }
    for (const [r, z, key] of [[0.96, 1.01, 'ember'], [0.68, 1.04, 'hot'], [0.36, 1.07, 'hottest']]) tube([0, 0, z - 0.02], [0, 0, z], [[0, r], [1, r]], key, 28);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; block(world(cos(a) * 0.72, sin(a) * 0.72, 1.06, a), rect(0.5, 0.06), 0.05, 'pit', 0.01); }
  }
  if (n === 2) { // Living foam: a flask in a cage, and it wells up out of it
    tube([0, 0, 0], [0, 0, 0.5], [[0, 1.2], [1, 1.12]], 'bare', 24);
    for (const [x, y, r] of [[0, 0, 0.72], [0.62, 0.3, 0.46], [-0.55, 0.42, 0.5], [-0.35, -0.6, 0.52], [0.45, -0.55, 0.42], [0.1, 0.78, 0.36], [0.95, -0.12, 0.28], [-0.95, -0.12, 0.3], [0.05, -0.98, 0.26]]) ball(30, 18, (d) => r * (1 + 0.07 * clouds(d[0] * 3 + x * 5, d[1] * 3 + y, d[2] * 3, 3)), 'foam', [x, y, 0.55 + r * 0.25]);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI + 0.3; tube([cos(a) * 1.35, sin(a) * 1.35, 0.7], [cos(a) * 1.02, sin(a) * 1.02, 1.05], [[0, 0.1], [1, 0.08]], 'red', 8); tube([-cos(a) * 1.35, -sin(a) * 1.35, 0.7], [-cos(a) * 1.02, -sin(a) * 1.02, 1.05], [[0, 0.1], [1, 0.08]], 'red', 8); }
  }
  if (n === 3) { // Mirror plates: polished, like an open fan
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 6; i++) { const a = ((i + ring * 0.5) / 6) * 2 * PI, r = ring ? 0.46 : 0.88, tip = ring ? 0.3 : 0.18, u = [cos(a), sin(a), -tip], f = frame([cos(a) * r, sin(a) * r, 0.35 + ring * 0.32], u, [-sin(a), cos(a), 0]), l = ring ? 0.44 : 0.5; block(f, [[-l, -0.12], [l * 0.55, -0.46], [l, 0], [l * 0.55, 0.46], [-l, 0.12]], 0.07, 'mirror', 0.03); }
    tube([0, 0, 0.6], [0, 0, 1.0], [[0, 0.3], [0.6, 0.26], [1, 0.16]], 'bone', 12, 'hot');
  }
  if (n === 4) { // Saw ring: a blade with long teeth
    const teeth = 14; block(world(0, 0, 0.25), [...Array(teeth * 2).keys()].map((i) => { const a = ((i + (i % 2 ? 0.95 : 0)) / (teeth * 2)) * 2 * PI, r = i % 2 ? 1.62 : 1.18; return [cos(a) * r, sin(a) * r]; }), 0.16, 'mirror', 0.04);
    tube([0, 0, 0.4], [0, 0, 0.52], [[0, 0.98], [1, 0.9]], 'dark', 24); for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI; block(world(cos(a) * 0.62, sin(a) * 0.62, 0.5, a + 0.5), rect(0.4, 0.24, 0.06), 0.05, 'ember', 0.01); }
    tube([0, 0, 0.5], [0, 0, 0.82], [[0, 0.32], [1, 0.24]], 'red', 6, 'bare');
  }
  if (n === 5) { // Scrap gun: a bundle of short wide barrels that look up, with something in each
    tube([0, 0, 0], [0, 0, 0.35], [[0, 1.25], [1, 1.2]], 'dark', 24);
    for (let i = 0; i < 7; i++) { const a = (i / 6) * 2 * PI, r = i === 6 ? 0 : 0.8, at = [cos(a) * r, sin(a) * r]; tube([...at, 0.3], [...at, 1.1 + (i === 6 ? 0.15 : 0)], [[0, 0.3], [0.7, 0.3], [0.72, 0.38], [1, 0.36]], i % 2 ? 'bone' : 'bare', 14, 'pit'); tube([...at, 1.1], [...at, 1.13 + (i === 6 ? 0.15 : 0)], [[0, 0.24], [1, 0.24]], i === 6 ? 'hottest' : i % 2 ? 'hot' : 'pit', 12); }
  }
  if (n === 6) { // Storm glass: a bit of the storm in a lens. The only violet that there is outside of it
    tube([0, 0, 0], [0, 0, 0.55], [[0, 1.25], [0.6, 1.25], [1, 1.12]], 'bone', 28);
    ball(64, 40, (d) => 0.98, 'storm', [0, 0, 0.35]);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + 0.5; horn([[cos(a) * 1.15, sin(a) * 1.15, 0.6], [cos(a) * 0.98, sin(a) * 0.98, 1.1], [cos(a) * 0.62, sin(a) * 0.62, 1.32]], (t) => 0.13 * (1 - 0.6 * t), 'bare', { n: 8, m: 14 }); }
  }
  return [done(`relic${n}`)];
};

// ---------------------------------------------------------------- salvage: a cargo pod of the old fleet that broke open, with one warm light still on
function pod() {
  reseed(58);
  const side = (w, h) => prof(w, w * 0.8, h * 0.6, -h * 0.5, -h), h = loft([[-2.6, side(0.75, 0.75)], [-2.2, side(1.05, 1)], [1.3, side(1.05, 1)], [1.7, side(0.9, 0.85)]], 'dark');
  for (const k of [0, 1, 7]) plate(h, k, -2.2, 1.3, k ? 1 : 2, (x) => (x < -1.2 ? 'red' : pick(['hull', 'red', 'bone', 'bare'])), { long: [0.5, 1.1], thick: [0.05, 0.12], skip: 0.1, busy: 0.7, lights: 0 });
  for (const x of [-2.25, -0.5, 1.25]) block(world(x, 0, 0.62), rect(0.2, 1.75), 0.16, 'bare', 0.03);
  // The end that tore off: bent ribs, and what fell out of it
  for (const [y, l, t] of [[-0.8, 1.1, 0.2], [-0.35, 0.6, -0.1], [0.2, 0.9, 0.15], [0.75, 1.3, -0.25]]) tube([1.6, y, 0.1], [1.7 + l, y + t, 0.05], [[0, 0.07], [1, 0.04]], 'gun', 6);
  for (const [x, y, l, k, t] of [[3.3, 0.35, 0.75, 'hull', 0.5], [2.9, -1.35, 0.6, 'red', -0.4], [3.9, -0.6, 0.5, 'bone', 1.1], [0.4, 1.75, 0.6, 'hull', 0.3]]) { block(world(x, y, -0.2, t), rect(l, l * 0.8, 0.05), 0.5, k, 0.05); block(world(x, y, 0.3, t), rect(l * 0.16, l * 0.7), 0.04, 'dark', 0.01); }
  block(world(-0.5, 0, 0.72), rect(0.75, 0.55, 0.12), 0.1, 'dark', 0.03); block(world(-0.5, 0, 0.82), rect(0.5, 0.3, 0.08), 0.03, 'hot', 0.01);
  return [done('pod')];
}

// ---------------------------------------------------------------- the skiff: one raider in a hull that was a lifeboat, with an engine that is too large and a gun that is too long
function skiff() {
  reseed(143);
  const big = { long: [0.4, 0.9], thick: [0.05, 0.12], skip: 0.1 };
  const h = loft([[-1.9, prof(0.55, 0.5, 0.25, -0.3, -0.5)], [-0.8, prof(0.8, 0.62, 0.3, -0.35, -0.6)], [0.9, prof(0.62, 0.5, 0.25, -0.3, -0.45)], [2.6, prof(0.16, 0.18, 0.08, -0.1, -0.16)]], 'dark');
  for (const k of [0, 1, 7]) plate(h, k, -1.8, 2.4, k ? 1 : 2, () => (rnd() < 0.75 ? 'ochre' : pick(['rust', 'hull'])), { ...big, busy: 0.4, lights: 0 });
  // One long wing with somebody's red on it, and one that is only a stump
  block(world(-0.5, 1.3, 0.0, 0.0), [[0.9, -0.8], [0.2, 1.5], [-1.0, 1.9], [-1.1, -0.8]], 0.16, 'ochre', 0.05); block(world(-0.7, 2.0, 0.17, 0.1), rect(0.75, 0.9, 0.08), 0.06, 'red', 0.02);
  for (const y of [1.0, 1.5]) block(world(-0.4, y, 0.17), rect(1.0, 0.07), 0.05, 'dark', 0.01);
  block(world(-0.6, -1.05, 0.0), [[0.7, 0.5], [0.3, -0.45], [-0.8, -0.3], [-0.9, 0.5]], 0.16, 'rust', 0.05); for (const y of [-1.5, -1.25]) tube([-0.6, y + 0.3, 0.08], [-0.9, y - 0.35, 0.05], [[0, 0.05], [1, 0.03]], 'gun', 6);
  // The gun lies on its left side
  tube([-0.6, 0.78, 0.42], [3.5, 0.72, 0.36], [[0, 0.2], [0.3, 0.2], [0.31, 0.11], [0.88, 0.09], [0.89, 0.16], [1, 0.14]], 'gun', 12, 'pit'); for (const x of [-0.2, 0.2, 0.6]) tube([x, 0.78, 0.42], [x + 0.14, 0.78, 0.42], [[0, 0.25], [1, 0.25]], 'rust', 10);
  // The engine, which was made for something else
  tube([-1.2, -0.1, 0.25], [-3.0, -0.1, 0.2], [[0, 0.45], [0.2, 0.68], [0.75, 0.72], [1, 0.6]], 'hull', 16, 'pit'); for (const x of [-1.7, -2.3]) tube([x, -0.1, 0.24], [x - 0.2, -0.1, 0.24], [[0, 0.78], [1, 0.78]], 'rust', 16);
  tube([-2.02, -0.1, 0.24], [-2.26, -0.1, 0.24], [[0, 0.75], [1, 0.75]], 'ember', 16); tube([-2.98, -0.1, 0.2], [-3.04, -0.1, 0.2], [[0, 0.54], [1, 0.5]], 'fire', 16);
  // Whoever flies it looks out of one small window
  block(world(0.75, -0.1, 0.5), rect(0.75, 0.6, 0.12), 0.2, 'hull', 0.05); for (const y of [-0.28, 0.08]) block(world(1.08, y, 0.6), rect(0.14, 0.26), 0.12, 'window', 0.01);
  tube([-0.4, -0.4, 0.6], [-1.3, -0.7, 1.3], [[0, 0.04], [1, 0.015]], 'gun', 6);
  return [done('skiff')];
}

// ---------------------------------------------------------------- a raider's missile: a pipe that was something else, a red head, and fins that don't match
function missile() {
  reseed(61);
  tube([-1.9, 0, 0], [1.5, 0, 0], [[0, 0.4], [0.1, 0.5], [0.85, 0.5], [1, 0.46]], 'ochre', 20);
  tube([1.45, 0, 0], [3.0, 0, 0], [[0, 0.62], [0.35, 0.6], [0.75, 0.34], [1, 0.04]], 'red', 20);
  for (const [x, key] of [[1.3, 'dark'], [0.1, 'rust'], [-1.3, 'dark']]) tube([x, 0, 0], [x + 0.22, 0, 0], [[0, 0.58], [1, 0.58]], key, 20);
  block(world(-0.6, 0.05, 0.46), rect(0.9, 0.42, 0.06), 0.1, 'rust', 0.03); block(world(0.72, -0.08, 0.46), rect(0.5, 0.34, 0.06), 0.09, 'bare', 0.03);
  // Three fins from three ships
  block(world(-1.4, 0.4, 0), [[0.9, 0], [-0.3, 1.25], [-0.95, 1.25], [-0.7, 0]], 0.14, 'ochre', 0.04); block(world(-1.4, -0.4, 0), [[0.7, 0], [-0.7, 0], [-1.1, -0.95], [-0.2, -1.05]], 0.14, 'red', 0.04);
  block(world(0.75, 0.42, 0), [[0.4, 0], [0.05, 0.5], [-0.25, 0.5], [-0.3, 0]], 0.12, 'bare', 0.03); block(world(0.75, -0.42, 0), [[0.4, 0], [-0.3, 0], [-0.25, -0.5], [0.05, -0.5]], 0.12, 'rust', 0.03);
  tube([-1.85, 0, 0], [-2.35, 0, 0], [[0, 0.34], [1, 0.52]], 'gun', 18, 'pit'); tube([-2.3, 0, 0], [-2.38, 0, 0], [[0, 0.42], [1, 0.38]], 'fire', 18);
  return [done('missile')];
}

// ---------------------------------------------------------------- the shieldback: a small sentinel that pushes a wall in front of itself. From behind, it is all open
function shieldback() {
  reseed(27);
  const arc = (a0, a1, r0, r1, k = 6) => { const q = []; for (let j = 0; j <= k; j++) q.push([cos(a0 + ((a1 - a0) * j) / k) * r1, sin(a0 + ((a1 - a0) * j) / k) * r1]); for (let j = k; j >= 0; j--) q.push([cos(a0 + ((a1 - a0) * j) / k) * r0, sin(a0 + ((a1 - a0) * j) / k) * r0]); return q; };
  // The shield: thick plates in an arc, the same on both sides
  both((s) => { for (let i = 0; i < 3; i++) { const a0 = s * (0.03 + i * 0.42), a1 = s * (0.4 + i * 0.42), up = 0.95 - i * 0.12; block(world(-0.6, 0, -0.6), arc(a0, a1, 2.75, 3.55 - i * 0.05), 0.7 + up, i === 1 ? 'bone' : 'gray', 0.12, 0.96); block(world(-0.6, 0, up + 0.08), arc(a0 + s * 0.06, a1 - s * 0.06, 2.92, 3.2), 0.08, 'graydark', 0.02); } });
  both((s) => block(world(-0.6, 0, -0.5), arc(s * 0.0, s * 1.3, 2.35, 2.78, 10), 0.9, 'graydark', 0.05));
  // Its body, with arms that hold the shield
  tube([-0.5, 0, -0.6], [-0.5, 0, 0.5], [[0, 0.7], [0.3, 1.3], [0.85, 1.35], [1, 1.15]], 'graydark', 20);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; if (abs(sin(a)) < 0.5 && cos(a) < 0) continue; block(world(-0.5, 0, 0.48), arc(a - 0.36, a + 0.36, 0.72, 1.28, 3), 0.16, i % 4 === 1 ? 'bone' : 'gray', 0.04, 0.98); }
  both((s) => { tube([-0.1, s * 0.9, 0.1], [1.35, s * 1.55, 0.2], [[0, 0.24], [0.5, 0.17], [1, 0.26]], 'gun', 10); tube([-0.6, s * 1.2, 0.0], [0.1, s * 2.3, 0.1], [[0, 0.22], [1, 0.2]], 'gun', 10); });
  ball(24, 14, () => 0.36, 'pale', [-0.3, 0, 0.62]); both((s) => block(world(-0.3, s * 0.42, 0.68), rect(0.95, 0.3, 0.08), 0.24, 'gray', 0.04));
  // Behind: hot vents without any plate over them
  for (let i = 0; i < 3; i++) block(world(-1.75 - i * 0.36, 0, 0.1), rect(0.2, 1.45 - i * 0.2), 0.3, 'hot', 0.01);
  both((s) => { block(world(-2.0, s * 0.95, -0.2), rect(1.5, 0.26, 0.06), 0.7, 'gray', 0.05); tube([-1.6, s * 1.35, 0.0], [-2.7, s * 1.45, 0.0], [[0, 0.24], [0.6, 0.3], [1, 0.24]], 'gun', 12, 'pit'); }); block(world(-2.1, 0, 0.1), rect(1.2, 0.1), 0.36, 'graydark', 0.02);
  return [done('shieldback')];
}

// ---------------------------------------------------------------- the clinger: a tick that never let go and grew broad. Four hooks in front, a flat back
function clinger() {
  reseed(88);
  const body = (x) => { const t = min(1, max(0, (x + 2.3) / 3.9)), w = max(0.02, sin(PI * (0.02 + 0.94 * t)) ** 0.5); return [2.05 * w * (1.12 - 0.3 * t), 0.75 * w, 0]; };
  sheet(44, 28, (u, v) => { const a = u * 2 * PI, x = 1.6 - v * 3.9, [ry, rz] = body(x), w = 1 + 0.04 * clouds(x * 2, a * 2, 5, 3); return [x, sin(a) * ry * w, cos(a) * rz * w]; }, 'flesh', { closed: true, from: (u, v) => [1.6 - v * 3.9, 0, 0] });
  // Hooks that reach around ahead, thick as its body, with a bright tip
  both((s) => {
    horn([[0.9, s * 1.2, 0], [2.1, s * 2.7, 0.5], [3.6, s * 2.6, 0.4], [4.4, s * 1.5, 0], [4.0, s * 0.75, -0.3]], (t) => 0.5 * (1 - t) ** 0.6 + 0.02, 'shell', { flat: 0.75, bumps: 0.05, m: 40, n: 16 });
    horn([[1.3, s * 0.6, 0.1], [2.3, s * 1.25, 0.45], [3.1, s * 1.0, 0.3], [3.4, s * 0.35, -0.1]], (t) => 0.3 * (1 - t) ** 0.7 + 0.015, 'shelldark', { flat: 0.8, bumps: 0.05 });
    for (let k = 0; k < 4; k++) horn([[2.9 + k * 0.42, s * (2.55 - k * 0.3), 0.3], [2.85 + k * 0.38, s * (2.2 - k * 0.3), 0.3], [2.7 + k * 0.36, s * (1.95 - k * 0.3), 0.2]], (t) => 0.11 * (1 - t) + 0.006, 'tooth', { n: 7, m: 8 });
    // Short legs along the side, held flat
    [[0.2, 0.6, 2.9, 0.9, 3.7], [-0.6, -0.7, 3.0, -1.3, 3.8], [-1.4, -1.9, 2.6, -3.0, 3.1]].forEach(([x, kx, ky, fx, fy]) => { horn([[x, s * 1.5, 0], [kx, s * ky, 0.4], [fx, s * fy, -0.4]], (t) => 0.27 * (1 - t) ** 0.6 + 0.02, 'shelldark', { flat: 0.8, bumps: 0.06 }); });
  });
  tube([1.4, 0, 0], [2.2, 0, -0.1], [[0, 0.5], [1, 0.36]], 'gum', 18, 'hot');
  for (let k = 0; k < 9; k++) { const a = (k / 9) * 2 * PI, y = cos(a), z = sin(a); horn([[2.0, y * 0.4, z * 0.4], [2.5, y * 0.42, z * 0.42], [2.9, y * 0.1, z * 0.1]], (t) => 0.1 * (1 - t) + 0.006, 'tooth', { n: 7, m: 8 }); }
  for (let k = 3; k >= 0; k--) { const x = 1.25 - k * 0.85; both((s) => scute(body, x, x - 1.15, s * 0.7, s * 1.45, 'shelldark', { lift: 0.2, thick: 0.16, ridges: 2, point: 0.3 })); scute(body, x + 0.15, x - 1.25, -0.78, 0.78, 'shell', { lift: 0.28, thick: 0.2, keel: 0.12, ridges: 3, point: -0.25 }); }
  both((s) => { for (const [x, y, z, r] of [[1.3, 0.75, 0.52, 0.13], [1.05, 1.05, 0.45, 0.1], [1.45, 0.4, 0.5, 0.09]]) ball(12, 8, () => r, 'pale', [x, s * y, z]); });
  return [done('clinger')];
}

// ---------------------------------------------------------------- the spitter: it keeps away and spits what it has drunk. A long snout like a barrel, and a bag behind it that is always full
function spitter() {
  reseed(137);
  const body = (x) => { const t = min(1, max(0, (x + 3.0) / 4.6)), w = max(0.02, sin(PI * (0.02 + 0.93 * t)) ** 0.55); return [1.5 * w * (1.25 - 0.55 * t), 0.95 * w, 0]; };
  sheet(48, 30, (u, v) => { const a = u * 2 * PI, x = 1.6 - v * 4.6, [ry, rz] = body(x), w = 1 + 0.05 * clouds(x * 2, a * 2, 7, 3); return [x, sin(a) * ry * w, cos(a) * rz * w]; }, 'flesh', { closed: true, from: (u, v) => [1.6 - v * 4.6, 0, 0] });
  // The bag, held by ribs that reach around it
  ball(36, 24, (d) => 1.12 * (1 + 0.05 * clouds(d[0] * 3, d[1] * 3, d[2] * 3, 3)) / hypot(d[0] / 1.25, d[1] / 1.0, d[2] / 0.8), 'belly', [-1.35, 0, 0.62]);
  for (let k = 0; k < 4; k++) both((s) => horn([[-0.45 - k * 0.62, s * 1.35, 0.55], [-0.5 - k * 0.64, s * 0.95, 1.3], [-0.6 - k * 0.6, s * 0.25, 1.62]], (t) => 0.15 * (1 - t) ** 0.7 + 0.015, 'shell', { n: 9, m: 14 }));
  // The snout: rings that get narrower, and a hot throat
  tube([1.2, 0, 0.05], [4.3, 0, 0], [[0, 0.62], [0.12, 0.5], [0.24, 0.58], [0.36, 0.42], [0.48, 0.5], [0.6, 0.35], [0.72, 0.42], [0.86, 0.32], [1, 0.46]], 'shelldark', 20, 'hot');
  both((s) => horn([[1.1, s * 0.75, 0.25], [2.2, s * 0.8, 0.3], [3.4, s * 0.62, 0.2], [4.5, s * 0.75, 0.05]], (t) => 0.2 * (1 - t) ** 0.7 + 0.012, 'shell', { flat: 0.7, bumps: 0.05 }));
  scute(body, 1.75, 0.0, -0.75, 0.75, 'shell', { lift: 0.3, thick: 0.2, keel: 0.2, ridges: 3, point: -0.35 });
  both((s) => { for (let k = 2; k >= 0; k--) { const x = 0.9 - k * 1.0; scute(body, x, x - 1.35, s * 0.85, s * 1.6, 'shelldark', { lift: 0.24, thick: 0.16, ridges: 2, point: 0.35 }); } });
  // Fins to hold still with, spread wide
  both((s) => { [[0.6, 1.0, 2.6, 0.1, 3.9], [-0.7, -0.9, 2.7, -2.1, 3.8], [-2.0, -2.6, 2.0, -4.2, 2.6]].forEach(([x, kx, ky, fx, fy]) => horn([[x, s * 1.1, 0], [kx, s * ky, 0.35], [fx, s * fy, -0.2]], (t) => 0.34 * (1 - t) ** 0.7 + 0.015, 'shelldark', { flat: 0.45, bumps: 0.06 })); });
  both((s) => { for (const [x, y, z, r] of [[1.25, 0.62, 0.62, 0.13], [0.95, 0.88, 0.55, 0.1]]) ball(12, 8, () => r, 'pale', [x, s * y, z]); });
  return [done('spitter')];
}

// ---------------------------------------------------------------- the brood: so full that its shell has burst open, and one sees what is in there
function brood() {
  reseed(512);
  const body = (x) => { const t = min(1, max(0, (x + 4.2) / 6.6)), w = max(0.02, sin(PI * (0.01 + 0.95 * t)) ** 0.5); return [2.9 * w * (1.2 - 0.45 * t), 1.7 * w, 0]; };
  sheet(56, 40, (u, v) => { const a = u * 2 * PI, x = 2.4 - v * 6.6, [ry, rz] = body(x), w = 1 + 0.07 * clouds(x * 1.5, a * 2, 2, 4); return [x, sin(a) * ry * w, cos(a) * rz * w]; }, 'flesh', { closed: true, from: (u, v) => [2.4 - v * 6.6, 0, 0] });
  // Its young, in warm sacs that push up between the plates
  const sacs = [[-0.6, 0, 0.82], [-1.7, 0.85, 0.75], [-1.6, -0.9, 0.7], [-2.7, 0.05, 0.78], [0.45, 0.75, 0.55], [0.4, -0.8, 0.5], [-0.75, 1.5, 0.5], [-0.8, -1.55, 0.52], [-2.75, 1.3, 0.48], [-2.7, -1.25, 0.5]];
  for (const [x, y, r] of sacs) { const [ry, rz] = body(x), z = rz * Math.sqrt(max(0.05, 1 - (y / ry) ** 2)); ball(24, 16, (d) => r * (1 + 0.06 * clouds(d[0] * 3 + x, d[1] * 3, d[2] * 3, 3)), 'belly', [x, y, z * 0.92]); for (let k = 0; k < 3; k++) { const a = k * 2.1 + x; horn([[x + cos(a) * r * 0.95, y + sin(a) * r * 0.95, z * 0.95], [x + cos(a + 0.5) * r * 0.7, y + sin(a + 0.5) * r * 0.7, z * 0.92 + r * 0.72], [x + cos(a + 1) * r * 0.25, y + sin(a + 1) * r * 0.25, z * 0.92 + r * 0.98]], (t) => 0.07 * (1 - t) + 0.012, 'shelldark', { n: 6, m: 10 }); } }
  // What is left of its shell, on the sides and over the head
  both((s) => { for (let k = 4; k >= 0; k--) { const x = 1.6 - k * 1.15; scute(body, x, x - 1.5, s * 0.98, s * 1.62, 'shell', { lift: 0.34, thick: 0.24, ridges: 2, keel: 0.1, point: 0.4, ragged: 0.14 }); } });
  scute(body, 2.3, 0.75, -0.95, 0.95, 'shell', { lift: 0.4, thick: 0.26, keel: 0.25, ridges: 3, point: -0.4 }); scute(body, -3.3, -4.3, -0.9, 0.9, 'shelldark', { lift: 0.25, thick: 0.18, ridges: 2, point: -0.3 });
  both((s) => {
    [[1.4, 2.3, 3.4, 3.2, 3.9], [0.3, 0.6, 4.1, 0.9, 5.0], [-1.2, -1.5, 4.2, -2.3, 5.1], [-2.6, -3.5, 3.6, -5.0, 4.0]].forEach(([x, kx, ky, fx, fy]) => { horn([[x, s * 2.0, -0.2], [kx, s * ky, 0.7], [fx, s * fy, -0.6]], (t) => 0.36 * (1 - t) ** 0.6 + 0.03, 'shelldark', { flat: 0.85, bumps: 0.06 }); });
    horn([[2.0, s * 0.8, 0], [3.2, s * 1.5, 0.3], [4.2, s * 1.1, 0.1], [4.6, s * 0.3, -0.1]], (t) => 0.36 * (1 - t) ** 0.7 + 0.015, 'shell', { flat: 0.75, bumps: 0.05 });
    for (const [x, y, z, r] of [[2.35, 0.55, 0.75, 0.13], [2.15, 0.9, 0.65, 0.1]]) ball(12, 8, () => r, 'pale', [x, s * y, z]);
  });
  return [done('brood')];
}

// ---------------------------------------------------------------- scrap: what is left of whatever was shot, still warm inside
const scrap = (n) => () => {
  reseed(700 + n * 13);
  const l = [0.8, 1.05, 1.3][n - 1];
  for (let i = 0; i < 2 + n; i++) { const a = i * 2.4 + n, r = i ? 0.55 * l : 0; block(world(cos(a) * r, sin(a) * r, -0.1 + i * 0.09, rnd() * 6), [[-0.8 * l, -0.4], [0.1, -0.62 * l], [0.75 * l, -0.2], [0.55, 0.5 * l], [-0.3, 0.38], [-0.62 * l, 0.6]], 0.12, pick(['bare', 'hull', 'rust', 'red', 'bone']), 0.03); }
  for (let i = 0; i < n + 1; i++) { const a = i * 1.9 + 0.5 * n; tube([cos(a) * 0.2, sin(a) * 0.2, 0.3], [cos(a) * (1 + 0.4 * rnd()) * l, sin(a) * (1 + 0.3 * rnd()) * l, 0.25], [[0, 0.09], [1, 0.05]], 'gun', 6); }
  ball(20, 12, () => 0.3 + n * 0.05, 'hot', [0, 0, 0.45]); for (let k = 0; k < 3; k++) { const a = k * 2.1; tube([cos(a) * 0.5, sin(a) * 0.5, 0.42], [cos(a + 2.4) * 0.5, sin(a + 2.4) * 0.5, 0.75], [[0, 0.05], [1, 0.05]], 'gun', 6); }
  return [done(`scrap${n}`)];
};

// ---------------------------------------------------------------- the drum: a power-up. The game puts its sign on the dark lid, so nothing is in the middle, and the warm light comes out all around it
function drum() {
  reseed(911);
  tube([0, 0, -0.5], [0, 0, 0.2], [[0, 1.5], [0.15, 1.66], [0.85, 1.66], [1, 1.55]], 'dark', 32);
  tube([0, 0, 0.18], [0, 0, 0.26], [[0, 1.5], [1, 1.5]], 'hot', 40);
  tube([0, 0, 0.2], [0, 0, 0.5], [[0, 1.16], [0.75, 1.16], [1, 1.08]], 'gun', 32);
  // A thick ring around it, in pieces, with four clamps that hold the lid
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, r = 1.86; block(world(cos(a) * r, sin(a) * r, -0.25, a), [[-0.24, -0.43], [0.24, -0.5], [0.24, 0.5], [-0.24, 0.43]], 0.55 + (i % 3) * 0.04, i % 3 === 0 ? 'red' : pick(['hull', 'bare', 'hull', 'rust']), 0.05); }
  for (let i = 0; i < 4; i++) { const a = PI / 4 + (i / 4) * 2 * PI; block(world(cos(a) * 1.55, sin(a) * 1.55, 0.2, a), rect(1.0, 0.34, 0.05), 0.4, 'bone', 0.04); block(world(cos(a) * 1.98, sin(a) * 1.98, 0.2, a), rect(0.3, 0.6, 0.05), 0.36, 'dark', 0.04); }
  return [done('drum')];
}

/** What the saw ring puts around the ship, cut from the side as one sees it from above: a chain with hooked teeth, and the arms that hold it. A link is 2 long from one pair of pins to the next, ahead is x, and out is y. */
const bone8 = (x, r, waist) => [[-x, -r], [-x * 0.35, -waist], [x * 0.35, -waist], [x, -r], [x + r * 0.7, -r * 0.7], [x + r, 0], [x + r * 0.7, r * 0.7], [x, r], [x * 0.35, waist], [-x * 0.35, waist], [-x, r], [-x - r * 0.7, r * 0.7], [-x - r, 0], [-x - r * 0.7, -r * 0.7]];
const link = (paint) => () => {
  reseed(931);
  // The inner plate to the next link lies deeper, and is dark
  block(world(1, 0, -0.12), bone8(0.5, 0.34, 0.25), 0.16, 'dark', 0.04);
  block(world(0, 0, 0.06), bone8(0.5, 0.46, 0.33), 0.2, paint, 0.06);
  block(world(0, 0, 0.26), rect(0.34, 0.2, 0.05), 0.04, 'pit', 0.01);
  for (const x of [-0.5, 0.5]) { tube([x, 0, 0.1], [x, 0, 0.36], [[0, 0.24], [0.7, 0.24], [1, 0.17]], 'gun', 14, 'bare'); block(world(x, 0, 0.36, 0.4 + x), rect(0.2, 0.05), 0.012, 'pit', 0.002); }
  return [done('link')];
};
/** A hook that leans the way it runs, ground bright along its back. The hot one is only the glowing edge. */
const sawtooth = (isHot) => () => {
  reseed(941);
  const hook = [[-0.78, 0], [0.62, 0], [0.7, 0.42], [0.62, 0.78], [0.98, 1.62], [0.42, 1.36], [-0.12, 0.96], [-0.56, 0.5]];
  if (!isHot) {
    block(world(0, 0, -0.1), hook, 0.2, 'mirror', 0.13);
    block(world(0.02, 0.3, 0.08), [[-0.52, -0.3], [0.5, -0.3], [0.54, 0.1], [0.3, 0.42], [-0.02, 0.36], [-0.4, 0.06]], 0.08, 'dark', 0.03);
    return [done('tooth')];
  }
  const back = [[0.62, 0.78], [0.98, 1.62], [0.42, 1.36], [-0.12, 0.96], [-0.56, 0.5]], thin = [[0.62, 0.86], [0.98, 1.62], [0.46, 1.27], [-0.02, 0.88], [-0.44, 0.47]];
  for (let i = 1; i < 4; i++) block(world(0, 0, 0), [back[i], back[i + 1], thin[i + 1], thin[i]], 0.05, i === 1 ? 'hottest' : i === 2 ? 'hot' : 'ember', 0.004);
  block(world(0, 0, 0), [back[0], back[1], [0.8, 1.42], [0.52, 0.84]], 0.05, 'hot', 0.004);
  return [done('hot')];
};
/** From the clamp on the hull, at 0, to the roller under the chain, at 4. */
function sawarm() {
  reseed(951);
  block(world(0, 0, 0), [[-0.8, -0.6], [0.3, -0.85], [0.75, -0.5], [0.75, 0.5], [0.3, 0.85], [-0.8, 0.6]], 0.34, 'red', 0.07);
  for (const [x, y] of [[-0.5, -0.32], [-0.5, 0.32], [0.3, -0.55], [0.3, 0.55]]) tube([x, y, 0.3], [x, y, 0.42], [[0, 0.11], [1, 0.09]], 'gun', 8);
  tube([0.1, 0, 0.42], [2.3, 0, 0.42], [[0, 0.34], [0.08, 0.38], [0.92, 0.38], [1, 0.3]], 'dark', 14); tube([2.2, 0, 0.42], [3.8, 0, 0.42], [[0, 0.19], [1, 0.19]], 'mirror', 12);
  for (const x of [0.7, 1.9]) tube([x - 0.1, 0, 0.42], [x + 0.1, 0, 0.42], [[0, 0.43], [1, 0.43]], 'bone', 14);
  block(world(3.8, 0, 0.2), rect(0.5, 1.5, 0.16), 0.3, 'hull', 0.06);
  for (const y of [-0.5, 0.5]) tube([4, y, 0.2], [4, y, 0.62], [[0, 0.3], [0.8, 0.3], [1, 0.22]], 'gun', 14, 'bare');
  return [done('arm')];
}

export const pieces = {
  raider: { make: raider, units: 75 }, sentinel: { make: sentinel, units: 50 }, leviathan: { make: leviathan, units: 200, split: true }, tick: { make: tick(false), units: 7 }, 'tick-fed': { make: tick(true), units: 7 },
  maw: { make: maw(true), units: 45 }, 'maw-asleep': { make: maw(false), units: 40 }, asteroid1: { make: asteroid(1, 2.4, [1.4, 1, 0.9]), units: 34 }, asteroid2: { make: asteroid(2, 2.4, [1, 1.1, 0.9]), units: 20 }, asteroid3: { make: asteroid(3, 2.4, [1.7, 0.9, 0.8]), units: 12 }, mine: { make: mine, units: 8 }, nest: { make: nest(false), units: 26 }, 'nest-torn': { make: nest(true), units: 26 }, skiff: { make: skiff, units: 15 }, missile: { make: missile, units: 7 }, shieldback: { make: shieldback, units: 14 }, clinger: { make: clinger, units: 15 }, spitter: { make: spitter, units: 14 }, brood: { make: brood, units: 30 },
  scrap1: { make: scrap(1), units: 3 }, scrap2: { make: scrap(2), units: 4 }, scrap3: { make: scrap(3), units: 5.5 }, pod: { make: pod, units: 18 }, drum: { make: drum, units: 9 },
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`relic${n}`, { make: relic(n), units: 9 }])),
  sawlink: { make: link('hull'), units: 6.2 }, sawlinkred: { make: link('red'), units: 6.2 }, sawtooth: { make: sawtooth(false), units: 3.6 }, sawtoothhot: { make: sawtooth(true), units: 3.2 }, sawarm: { make: sawarm, units: 9 },
};
/** The leviathan along a bent line, for pictures. */
export function pose(parts, { n = 9, amp = 0.32, phase = 0 } = {}) {
  const [h, ...rest] = parts, t = rest.pop(), made = [h];
  let a = 0.1, p = [0, 0]; const put = (ob, x, y, r) => { ob.location = [x, y, 0]; ob.rotation_euler = [0, 0, r]; };
  put(h, 0, 0, a);
  p = [-1.55 * cos(a), -1.55 * sin(a)];
  for (let i = 0; i <= n; i++) { a = amp * sin(i * 0.62 + phase); const k = 1 - 0.025 * i, step = 2.75 * k, last = i === n, ob = last ? t : i < rest.length ? rest[i] : D.objects.new(`copy${i}`, rest[[0, 3][i % 2]].data); if (!last && i >= rest.length) C.scene.collection.objects.link(ob); p = [p[0] - (cos(a) * step) / 2, p[1] - (sin(a) * step) / 2]; put(ob, p[0], p[1], a); ob.scale = [k, k, k]; p = [p[0] - (cos(a) * step) / 2, p[1] - (sin(a) * step) / 2]; made.push(ob); }
  return made;
}
