// What lies around in the Cinder's rooms. Nothing here does anything in the game, and it is all below people's feet or along the walls.
// Tall things are only in the `piles` of layout.json, because those are solid. x, y, sizes and radii are units of the game, `z` and `h` are Blender's (a unit is 0.42).

/** `kit` has the helpers of cinder.js. */
export function furnish(kit, layout) {
  const { ring, block, tube, world, shift, rect, disk, G, U, FLOOR } = kit;
  const { PI, cos, sin, max, min, hypot, floor, round, abs } = Math;
  let seed = 77;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const between = (a, b) => a + (b - a) * rnd(), pick = (l) => l[floor(rnd() * l.length)];
  const DEEP = layout.deck.deep, Z = FLOOR + 0.004;
  /** A frame that stands at x, y and is turned by `turn`, clockwise on the screen. */
  const place = (x, y, z = Z, turn = 0) => { const [a, b] = G([x, y]); return world(a, b, z, -turn); };
  /** A box on a frame, with its middle at a, b. */
  const box = (f, a, b, w, d, z, h, key, inset = 0.012, cut = 0) => block(shift(f, a * U, b * U, z), rect(w * U, d * U, cut * U), h, key, inset);
  const round_ = (f, a, b, r, z, h, key, inset = 0.012, n = 18) => block(shift(f, a * U, b * U, z), disk(r * U, n), h, key, inset);
  const smooth = (pts, n = 7) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const p = [pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(pts.length - 1, i + 2)]]; for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map((c) => 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * t + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * t * t + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * t ** 3))); } } out.push(pts.at(-1)); return out; };
  /** A hose or cable that lies on the floor through these places. */
  const hose = (pts, r = 0.07, key = 'rubber', z = Z, soft = true) => { const line = soft ? smooth(pts) : pts; for (let i = 0; i < line.length - 1; i++) { const a = G(line[i]), b = G(line[i + 1]); if (hypot(a[0] - b[0], a[1] - b[1]) > 1e-4) tube([...a, z + r * U], [...b, z + r * U], [[0, r * U], [1, r * U]], key, 6); } };
  /** Several cables beside each other, held together by clips. */
  const loom = (pts, keys, r = 0.055) => { keys.forEach((key, i) => { const o = (i - (keys.length - 1) / 2) * r * 2.5; hose(pts.map(([x, y], k) => { const q = pts[min(k + 1, pts.length - 1)], p = pts[max(k - 1, 0)], l = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [x - ((q[1] - p[1]) / l) * o, y + ((q[0] - p[0]) / l) * o]; }), r, key); }); };
  const coil = (x, y, r, key, turns = 3) => { const pts = []; for (let i = 0; i <= turns * 14; i++) { const a = (i / 14) * 2 * PI, q = r * (1 - (i / (turns * 14)) * 0.5); pts.push([x + cos(a) * q, y + sin(a) * q]); } pts.unshift([x + r * 1.5, y - r * 0.7]); hose(pts, 0.06, key, Z, false); };

  // ---------- things
  /** A crate: corners of steel, and a lid with planks, a cross, a stripe or a handle. */
  function crate(f, w, d, z, h, key, kind = floor(rnd() * 5)) {
    box(f, 0, 0, w, d, z, h, key, 0.014, 0.04);
    const t = z + h - 0.002, e = 0.13, rim = key === 'dark' ? 'gun' : rnd() < 0.45 ? 'dark' : key;
    for (const s of [-1, 1]) { box(f, s * (w / 2 - e / 2), 0, e, d, z, h + 0.022, rim, 0.008); box(f, 0, s * (d / 2 - e / 2), w - 2 * e, e, z, h + 0.016, rim, 0.008); }
    if (kind === 0) { const n = max(2, round(w / 0.3)); for (let i = 0; i < n; i++) box(f, (i - (n - 1) / 2) * ((w - 0.3) / n), 0, (w - 0.3) / n - 0.035, d - 0.3, t, 0.012, key, 0.005); }
    if (kind === 1) box(f, 0, 0, w * 0.55, d * 0.5, t, 0.018, 'red', 0.007, 0.05);
    if (kind === 2) for (const s of [-1, 1]) box(f, s * w * 0.2, 0, 0.1, d - 0.26, t, 0.014, 'bonedim', 0.004);
    if (kind === 3) { box(f, 0, 0, w - 0.36, d - 0.36, t, 0.012, 'pit', 0.004); box(f, 0, 0, w * 0.32, 0.1, t + 0.01, 0.025, 'edge', 0.008); }
    if (kind === 4) { box(f, -w * 0.18, 0, w * 0.26, d * 0.34, t, 0.01, 'bonedim', 0.003); box(f, w * 0.24, d * 0.2, 0.12, 0.12, t, 0.02, 'gun', 0.005); }
  }
  /** A drum that stands. */
  function drum(x, y, r, h, key, z = Z) { const f = place(x, y, z, rnd() * 6); round_(f, 0, 0, r, 0, h, key, 0.02, 22); round_(f, 0, 0, r * 0.86, h - 0.002, 0.012, 'dark', 0.004, 22); round_(f, 0, 0, r * 0.78, h + 0.008, 0.008, key, 0.004, 22); round_(f, r * 0.45, 0, r * 0.17, h + 0.012, 0.022, 'edge', 0.005, 8); }
  /** A gas bottle or a shell that lies on its side. */
  function bottle(x, y, l, r, turn, key, tip = 'gun', z = Z) { const f = place(x, y, z + r * U, turn), a = shift(f, (-l / 2) * U, 0).o, b = shift(f, (l / 2) * U, 0).o; tube(a, b, [[0, r * U * 0.7], [0.06, r * U], [0.74, r * U], [0.86, r * U * 0.5], [1, r * U * 0.4]], key, 12, tip); }
  /** Empty cases, thrown out by the guns. */
  function casings(x, y, wide, deep, n) { for (let i = 0; i < n; i++) { const t = rnd() * 2 * PI, q = Math.sqrt(-2 * Math.log(1 - 0.98 * rnd())) * 0.42, f = place(x + cos(t) * q * wide, y + sin(t) * q * deep, Z + 0.024, rnd() * PI); tube(shift(f, -0.15 * U, 0).o, shift(f, 0.15 * U, 0).o, [[0, 0.055 * U], [0.12, 0.068 * U], [1, 0.062 * U]], 'brass', 8, 'pit'); } }
  /** Steel bars over a dark channel in the floor. */
  function grate(x, y, w, d) {
    const f = place(x + w / 2, y + d / 2, Z), long = w > d, l = long ? w : d, s = long ? d : w, n = round(l / 0.24);
    box(f, 0, 0, w, d, 0, 0.004, 'well', 0);
    for (let i = 0; i < n; i++) { const o = (i + 0.5 - n / 2) * (l / n); long ? box(f, o, 0, 0.09, s, 0, 0.012, 'floorbar', 0.003) : box(f, 0, o, s, 0.09, 0, 0.012, 'floorbar', 0.003); }
    for (const q of [-1, 1]) { long ? box(f, 0, q * s / 2, l + 0.1, 0.1, 0, 0.016, 'dark', 0.004) : box(f, q * s / 2, 0, 0.1, l + 0.1, 0, 0.016, 'dark', 0.004); }
  }
  /** A lid in the floor, with bolts and a handle. */
  function hatch(x, y, w = 1.5, d = 1.5) { const f = place(x, y, Z); box(f, 0, 0, w, d, 0, 0.007, 'pit', 0.002, 0.2); box(f, 0, 0, w - 0.12, d - 0.12, 0, 0.012, 'floorbar', 0.004, 0.18); for (const a of [-1, 1]) for (const b of [-1, 1]) round_(f, a * (w / 2 - 0.27), b * (d / 2 - 0.27), 0.055, 0.011, 0.006, 'edge', 0.002, 6); box(f, 0, 0.1, w * 0.3, 0.16, 0.011, 0.002, 'pit', 0); box(f, 0, 0.1, w * 0.26, 0.05, 0.012, 0.01, 'gun', 0.003); }
  /** A plate that someone has bolted or welded over an old hole. */
  function patch(x, y, w, d, turn, key = 'dark') { const f = place(x, y, Z, turn); box(f, 0, 0, w, d, 0, 0.008, key, 0.003, 0.12); for (const a of [-1, 1]) for (const b of [-1, 0, 1]) round_(f, a * (w / 2 - 0.12), b * (d / 2 - 0.14), 0.04, 0.007, 0.006, 'edge', 0.002, 6); }
  /** A pipe along a wall from x0 to x1, with flanges, and a wheel to turn it off. */
  function pipe(x0, x1, y, r, key, z = 0.16, wheel = 0) {
    tube([...G([x0, y]), z], [...G([x1, y]), z], [[0, r * U], [1, r * U]], key, 12);
    for (let x = x0 + 0.2; x < x1; x += 2.6) tube([...G([x, y]), z], [...G([x + 0.16, y]), z], [[0, r * U * 1.32], [1, r * U * 1.32]], 'gun', 12);
    if (wheel) { const f = place(wheel, y, z + r * U); round_(f, 0, 0, 0.09, 0, 0.09, 'gun', 0.005, 8); for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * PI, b = ((i + 1.1) / 14) * 2 * PI, P = (t) => shift(f, cos(t) * 0.36 * U, sin(t) * 0.36 * U, 0.09).o; tube(P(a), P(b), [[0, 0.018], [1, 0.018]], 'red', 6); } for (const a of [0.3, 1.87]) box({ ...f, ...(() => { const c = cos(a), s = sin(a); return { u: [c, s, 0], v: [-s, c, 0] }; })() }, 0, 0, 0.7, 0.07, 0.08, 0.016, 'red', 0.004); }
  }
  /** Tools, and what people leave behind. */
  function wrench(x, y, turn, l = 0.7) { const f = place(x, y, Z, turn); box(f, 0, 0, l, 0.09, 0, 0.018, 'edge', 0.005); round_(f, l / 2, 0, 0.12, 0, 0.022, 'edge', 0.005, 8); box(f, l / 2 + 0.07, 0, 0.12, 0.08, 0.02, 0.004, 'pit', 0); round_(f, -l / 2, 0, 0.085, 0, 0.02, 'edge', 0.005, 6); }
  function toolbox(x, y, turn, key = 'red') { const f = place(x, y, Z, turn); box(f, 0, 0, 1.0, 0.48, 0, 0.13, key, 0.02); box(f, 0, 0, 0.94, 0.05, 0.128, 0.004, 'pit', 0); box(f, 0, 0, 0.5, 0.07, 0.13, 0.05, 'gun', 0.01); for (const s of [-1, 1]) box(f, s * 0.33, -0.2, 0.1, 0.1, 0.12, 0.016, 'edge', 0.003); }
  function mug(x, y, key = 'bone', z = Z) { const f = place(x, y, z, rnd() * 6); round_(f, 0, 0, 0.13, 0, 0.08, key, 0.008, 14); round_(f, 0, 0, 0.095, 0.079, 0.003, 'pit', 0, 14); box(f, 0.17, 0, 0.1, 0.05, 0.02, 0.04, key, 0.008); }
  function sheet(x, y, w, d, turn, z = Z) { const f = place(x, y, z, turn); box(f, 0, 0, w, d, 0, 0.004, 'paper', 0.001); for (let i = 0; i < 4; i++) box(f, between(-0.05, 0.05) * w, (i - 1.5) * d * 0.2, w * between(0.4, 0.75), 0.022, 0.0035, 0.002, 'gun', 0); }
  function bucket(x, y) { const f = place(x, y); round_(f, 0, 0, 0.32, 0, 0.17, 'bare', 0.012, 18); round_(f, 0, 0, 0.27, 0.169, 0.003, 'well', 0, 18); }
  function sack(x, y, w, d, turn, z = Z, key = 'canvas') { const f = place(x, y, z, turn); box(f, 0, 0, w, d, 0, 0.11, key, 0.045, 0.12); box(f, 0, 0, w * 0.75, d * 0.7, 0.09, 0.05, key, 0.03, 0.1); box(f, w * 0.44, 0, 0.12, d * 0.34, 0.06, 0.05, 'rope', 0.02); }
  /** A stool that is bolted to the floor. */
  function stool(x, y, key = 'cushion') { const f = place(x, y, Z, rnd()); round_(f, 0, 0, 0.42, 0, 0.012, 'gun', 0.004, 14); round_(f, 0, 0, 0.36, 0.02, 0.15, key, 0.03, 18); round_(f, 0, 0, 0.06, 0.168, 0.006, 'edge', 0.002, 8); }
  /** A cabinet full of electronics, seen from above: vents, a cable, and a few tiny lights. */
  function cabinet(f, w, d, h) { box(f, 0, 0, w, d, 0, h, 'dark', 0.022, 0.05); const n = max(2, floor((w - 0.4) / 0.16)); for (let i = 0; i < n * 0.6; i++) box(f, -w / 2 + 0.25 + i * 0.16, d * 0.1, 0.08, d * 0.5, h - 0.001, 0.003, 'pit', 0); box(f, w * 0.27, d * 0.08, w * 0.28, d * 0.5, h, 0.02, 'hull', 0.008); for (let i = 0; i < 4; i++) if (rnd() < 0.75) box(f, w * 0.27 + (i - 1.5) * 0.12, d * 0.08, 0.055, 0.055, h + 0.019, 0.004, i % 3 ? 'screen2' : 'screen', 0); }

  // ---------- the piles: what is tall, and solid
  const skins = ['hull', 'crate', 'crate', 'dark', 'bare', 'crate2'];
  /** Crates in a row, close together and each a little askew, and more on top of them. Never past the edge. */
  function stack([x, y, w, d], { high = 0.34, second = 0.7, third = 0.25, keys = skins, sizes = [1.05, 1.7] } = {}) {
    const wide = w > d, long = wide ? w : d, thick = wide ? d : w;
    const spots = (long1, z, h, much) => { let at = 0; while (at < long - 0.45) { let l = min(between(...long1), long - at); if (long - at - l < 0.5) l = long - at; const t = min(thick, max(thick * between(0.78, 1), l * 0.55)), tall = h * between(0.82, 1.12), a = at + l / 2, b = thick / 2 + (rnd() - 0.5) * (thick - t); if (rnd() < much) crate(place(wide ? x + a : x + b, wide ? y + b : y + a, z, (rnd() - 0.5) * (z > 0.1 ? 0.24 : 0.03)), (wide ? l : t) - 0.09, (wide ? t : l) - 0.09, 0, tall, pick(keys)); at += l; } };
    spots(sizes, Z, high, 1); spots([0.75, 1.15], Z + high * 1.1, high * 0.72, second); if (third) spots([0.6, 0.85], Z + high * 1.85, high * 0.5, third);
  }
  /** Drums, two or three deep, as many as there is room for. */
  function drums([x, y, w, d], keys = ['red', 'dark', 'bare', 'hull']) { const r = min(w, d) / 2 - 0.05, n = floor(max(w, d) / (2 * r + 0.06)), l = max(w, d) / n; for (let i = 0; i < n; i++) w > d ? drum(x + (i + 0.5) * l, y + d / 2, r, between(0.36, 0.44), pick(keys)) : drum(x + w / 2, y + (i + 0.5) * l, r, between(0.36, 0.44), pick(keys)); }
  const cabinets = ([x, y, w, d], n) => { const wide = w > d; for (let i = 0; i < n; i++) wide ? cabinet(place(x + ((i + 0.5) * w) / n, y + d / 2), w / n - 0.06, d - 0.04, between(0.46, 0.6)) : cabinet(place(x + w / 2, y + ((i + 0.5) * d) / n, Z, PI / 2), d / n - 0.06, w - 0.04, between(0.46, 0.6)); };
  /** Shells for the guns that lie on top of each other in a frame. */
  function shells([x, y, w, d]) { box(place(x + w / 2, y + d / 2), 0, 0, w, d, 0, 0.1, 'dark', 0.02, 0.06); const n = floor((w - 0.3) / 0.3); for (let i = 0; i < n; i++) bottle(x + 0.3 + i * 0.3, y + d / 2, d - 0.24, 0.135, y < 11 ? PI / 2 : -PI / 2, i % 5 === 2 ? 'red' : 'bonedim', 'bare', Z + 0.09); for (const s of [0.24, 0.76]) box(place(x + w / 2, y + d * s), 0, 0, w, 0.09, 0.08, 0.13, 'gun', 0.01); }
  /** A mattress with a blanket and a pillow: somebody sleeps next to the gun. */
  function bunk([x, y, w, d], key) { const f = place(x + w / 2, y + d / 2); box(f, 0, 0, w, d, 0, 0.16, 'gun', 0.02, 0.05); box(f, 0, 0, w - 0.14, d - 0.14, 0.15, 0.08, 'canvas', 0.035, 0.08); box(f, w * 0.14, 0, w * 0.62, d - 0.08, 0.2, 0.05, key, 0.03, 0.1); box(f, -w * 0.15, 0, 0.3, d - 0.1, 0.22, 0.045, 'paper', 0.02, 0.05); box(f, -w * 0.37, 0.02, w * 0.16, d * 0.62, 0.22, 0.06, 'paper', 0.035, 0.08); }
  const looking = (x, y, angle) => { const f = place(x, y); const c = cos(angle), s = sin(angle), u = [c, s, 0]; return { ...f, u, v: [s, -c, 0] }; }; // -v points to where its people look
  /** The reactor, with its shield, its rods and what holds them down. */
  function reactor([rx, ry], reach) {
    const on = (a, r) => [rx + cos(a) * r, ry + sin(a) * r];
    // Its floor: bars all around, over the dark
    ring([rx, ry], reach, reach + 0.42, Z, 0.012, 'dark', 0, 1, 48);
    // The shield: thick plates in a ring, some of them red, with bolts
    ring([rx, ry], 0, reach, Z, 0.16, 'dark', 0, 1, 48);
    for (let i = 0; i < 12; i++) { ring([rx, ry], 1.98, reach - 0.04, 0.1, i % 3 === 0 ? 0.52 : 0.46, i % 3 === 0 ? 'red' : i % 3 === 1 ? 'hull' : 'dark', (i + 0.05) / 12, (i + 0.95) / 12, 6); for (const o of [0.25, 0.75]) { const [x, y] = on(((i + o) / 12) * 2 * PI, 2.42); round_(place(x, y, i % 3 === 0 ? 0.62 : 0.56), 0, 0, 0.07, 0, 0.022, 'edge', 0.006, 6); } }
    ring([rx, ry], 1.8, 1.98, 0.1, 0.5, 'gun', 0, 1, 48); ring([rx, ry], 0, 1.8, 0.1, 0.12, 'well', 0, 1, 40);
    // The rods, whiter to the middle, where it is hottest
    for (let i = -5; i <= 5; i++) for (let k = -5; k <= 5; k++) { const x = (i + k / 2) * 0.37, y = k * 0.37 * 0.866, q = hypot(x, y); if (q > 1.66) continue; const f = place(rx + x, ry + y, 0.2); round_(f, 0, 0, 0.165, 0, 0.12, 'gun', 0.01, 10); round_(f, 0, 0, 0.125, 0.118, 0.02, (i * 7 + k * 3) % 11 === 5 ? 'pit' : q < 0.5 ? 'rod0' : q < 0.95 ? 'rod1' : q < 1.35 ? 'rod2' : 'rod3', 0.004, 10); }
    // What holds it down: three arms over the top, with a drive for the rods where they meet
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + PI / 2, f = { ...place(rx, ry, 0.56) }, u = [cos(a), -sin(a), 0]; const g = { ...f, u, v: [-u[1], u[0], 0] }; box(g, 1.02, 0, 2.0, 0.2, 0, 0.07, 'dark', 0.015); box(g, 1.02, 0, 1.6, 0.06, 0.068, 0.012, 'edge', 0.004); box(g, 2.12, 0, 0.66, 0.74, -0.02, 0.16, 'bare', 0.03, 0.12); box(g, 2.12, 0, 0.36, 0.42, 0.138, 0.03, 'bonedim', 0.008, 0.06); }
    round_(place(rx, ry, 0.56), 0, 0, 0.34, 0, 0.13, 'bare', 0.03, 18); round_(place(rx, ry, 0.69), 0, 0, 0.2, 0, 0.03, 'red', 0.008, 12);
  }
  if (kit.arrange) return kit.arrange({ place, box, round_, hose, loom, coil, crate, drum, bottle, casings, grate, hatch, patch, pipe, wrench, toolbox, mug, sheet, bucket, sack, stool, cabinets, stack, drums, shells, bunk, screen, keys, console_, looking, reactor });

  const [supLeft, supRight, airUp, airLow, bunkUp, up2, up3, up4, low1, low2, low3, helmUp, helmLow, nav] = layout.piles;
  const goods = ['crate', 'crate', 'crate2', 'bare', 'crate', 'hull'];
  stack(supLeft, { high: 0.36, second: 1, third: 0.75, keys: goods, sizes: [1.25, 1.9] }); stack(supRight, { high: 0.36, second: 0.95, third: 0.75, keys: goods, sizes: [1.25, 1.9] });
  cabinets(airUp, 3); drums(airLow, ['air', 'bare', 'air']);
  bunk(bunkUp, 'blanket'); stack(up2, { second: 0.75 }); shells(up3); drums(up4); stack(low1, { second: 0.8 }); shells(low2); stack(low3, { second: 0.5 });
  cabinets(helmUp, 3); cabinets(helmLow, 2); cabinets(nav, 3);

  // ---------- the hall: a way for people, with drains beside it and cables under the pipes
  for (const [x, w] of [[27, 3.4], [44, 3.4], [68, 3.4], [80, 2.6], [96, 3.4], [110, 3]]) { grate(x, 8.35, w, 0.45); grate(x + 2, 13.25, w, 0.45); }
  hatch(52, 11); hatch(92.5, 11.2); patch(33, 12, 1.7, 1.1, 0.06); patch(74.5, 9.8, 1.2, 1.5, -0.04, 'deck'); patch(107, 12.1, 2, 1.1, 0.03);
  for (const [x0, x1, y] of [[35, 45, 7.95], [66, 76, 7.95], [93.4, 98.4, 7.95], [35, 45.4, 14.02], [79, 86.4, 14.02], [92.6, 101.4, 14.02]]) { const s = y < 11 ? 1 : -1; loom([[x0, y], [x0 + 2, y + 0.1 * s], [(x0 + x1) / 2, y - 0.02 * s], [x1 - 1.6, y + 0.12 * s], [x1, y]], ['rubber', 'gun', 'rubber'], 0.05); for (let x = x0 + 1; x < x1; x += 2.3) box(place(x, y + 0.04 * s), 0, 0, 0.14, 0.62, 0, 0.05, 'dark', 0.01); }
  for (const [x, y] of [[53.4, 7.9], [58, 14.05], [70, 14.05], [106.6, 7.9], [84.6, 7.9]]) { const f = place(x, y); box(f, 0, 0, 1.3, 0.62, 0, 0.2, 'hull', 0.02, 0.06); box(f, -0.25, 0, 0.55, 0.38, 0.2, 0.01, 'red', 0.004); box(f, 0.35, 0, 0.22, 0.22, 0.2, 0.02, 'gun', 0.006); }
  wrench(56.7, 8.2, 0.5); sheet(38.6, 13.6, 0.42, 0.56, 0.7); mug(71.2, 13.75);

  // ---------- the guns: shells, empty cases, cables to each gun, and what one needs to keep them running
  for (const { pivot: [gx], stand: [, sy] } of layout.guns) {
    const s = sy < DEEP / 2 ? 1 : -1, Y = (y) => (s > 0 ? y : DEEP - y);
    casings(gx + 2.3, Y(1.6), 1.5, 0.75, 34); casings(gx - 2.4, Y(1.3), 0.9, 0.5, 14); casings(gx + 0.2, Y(4.9), 2.6, 0.5, 9);
    const l = gx === 71 ? 4.4 : 7.5; // The airlock is next to that one
    hose([[gx - 1.2, Y(0.3)], [gx - 1.9, Y(0.95)], [gx - 3, Y(0.98)], [gx - 7.4, Y(0.9)], [gx - 8.2, Y(0.45)]], 0.09, 'rubber'); hose([[gx + 1.2, Y(0.3)], [gx + 1.8, Y(1.0)], [gx + 3.2, Y(1.02)], [gx + l - 0.5, Y(0.95)], [gx + l, Y(0.3)]], 0.07, 'gun');
  }
  // Belts of shells from the racks to the guns
  for (const [gx, y0] of [[40, 0], [107, 0], [69, 22]]) { const s = y0 ? -1 : 1, line = smooth([[gx - 3.4, y0 + s * 0.8], [gx - 2.7, y0 + s * 1.45], [gx - 1.7, y0 + s * 1.3], [gx - 1.0, y0 + s * 0.55]], 9); line.forEach((p, i) => { const q = line[min(i + 1, line.length - 1)], b = line[max(i - 1, 0)]; bottle(p[0], p[1], 0.46, 0.055, Math.atan2(q[1] - b[1], q[0] - b[0]) + PI / 2, 'brass', 'bone'); }); }
  toolbox(47.9, 0.5, 0.05); wrench(47.1, 1.3, 0.9); bucket(61.6, 0.5); drum(62.4, 0.5, 0.36, 0.2, 'dark'); toolbox(62.2, 21.5, -0.06, 'hull'); wrench(61.2, 21.2, 2.2);
  coil(31.4, 0.75, 0.5, 'rubber'); coil(98.4, 0.75, 0.5, 'rubber'); sack(99.1, 21.4, 0.9, 0.7, 0.2);
  mug(29.5, 0.5); sheet(29.6, 1.3, 0.4, 0.55, -0.4); patch(36.4, 4.6, 1.5, 1.2, 0.05); patch(75.6, 17.6, 1.9, 1.2, -0.03); patch(103, 4.8, 1.3, 1.3, 0.04); hatch(114, 18.3, 1.6, 1.6); hatch(29.7, 18.4, 1.6, 1.6);
  // Low boxes with shells, against the inner walls
  for (const [x, y] of [[36.6, 6.05], [43.6, 6.05], [71, 6.05], [106.6, 6.05], [38, 15.95], [44.4, 15.95], [67.4, 15.95], [109, 15.95], [57, 6.05], [53, 15.95]]) { const f = place(x, y, Z, (rnd() - 0.5) * 0.08), w = between(1.2, 1.7); crate(f, w, 0.72, 0, between(0.12, 0.19), pick(skins)); if (rnd() < 0.6) { const g = place(x + w / 2 + 0.55, y + 0.02, Z, (rnd() - 0.5) * 0.2); crate(g, 0.75, 0.68, 0, 0.12, pick(skins)); } }

  // Barrels to put in when the old ones are worn out, side by side on two beams
  for (const [x, y] of [[27, 5.75], [27.1, 16.25]]) { for (const s of [-1, 1]) box(place(x + s, y), 0, 0, 0.16, 1.1, 0, 0.05, 'dark', 0.01); for (let i = 0; i < 3; i++) bottle(x + (i % 2) * 0.14, y + (i - 1) * 0.34, 3.3, 0.13, i === 2 ? 0.03 : 0, i === 1 ? 'gun' : 'bare', 'pit', Z + 0.045); }
  hose([[30.5, 5.9], [31.6, 4.9], [33.4, 5.3], [34.6, 6.0]], 0.07, 'rubber'); coil(74.6, 5.7, 0.45, 'gun'); sack(82.8, 5.9, 1.1, 0.75, 0.1); sack(78.2, 16.2, 0.9, 0.7, 1.2, Z, 'canvas2'); toolbox(98.4, 5.9, 0.05); drum(117.2, 6.0, 0.38, 0.2, 'red'); bucket(116.6, 16.2); mug(48.9, 15.8);

  // ---------- the air: thick pipes along the hull and into the fans, and bottles
  for (const y of [0.36, 21.64]) pipe(12.3, 19.9, y, 0.3, 'air', 0.16, 14);
  for (const s of [-1, 1]) { const Y = (y) => 11 + s * y; for (const x of [15, 17.4]) hose([[x, Y(10.3)], [x, Y(9.6)]], 0.26, 'air', Z, false); hose([[20.6, Y(9.4)], [20.2, Y(8.4)], [20.9, Y(7.2)], [19.7, Y(6.2)]], 0.13, 'hose'); hose([[12.2, Y(4)], [12.8, Y(3.5)], [13.4, Y(3)], [14, Y(3.2)]], 0.1, 'rubber'); }
  grate(20.9, 5.2, 0.9, 3.2); grate(20.9, 13.6, 0.9, 3.2); patch(18.9, 12.6, 1.4, 1.1, 0.05);
  for (let i = 0; i < 3; i++) bottle(23.45 - i * 0.42, 5.6 + (i % 2) * 0.15, 1.5, 0.19, PI / 2, i === 1 ? 'red' : 'air'); bottle(22.6, 17.6, 1.5, 0.19, 1.2, 'air'); toolbox(23.4, 15.4, PI / 2 + 0.05); wrench(19.4, 9.4, 2.5); bucket(12.6, 15.3);

  // ---------- supplies: more boxes than room for them
  crate(place(86.95, 6.0, Z + 0.17, -0.2), 0.62, 0.55, 0, 0.1, 'bare', 1); crate(place(86.85, 2.35, Z, 0.12), 0.8, 0.95, 0, 0.16, 'crate2', 3); crate(place(94.15, 5.05, Z, 0.07), 0.8, 0.7, 0, 0.15, 'crate', 4); crate(place(93.7, 6.0, Z + 0.2, 0.25), 0.6, 0.5, 0, 0.09, 'crate', 2);
  crate(place(87.25, 5.95, Z, 0.09), 1.0, 0.86, 0, 0.17, 'crate', 2); crate(place(93.75, 5.9, Z, -0.12), 1.05, 0.9, 0, 0.2, 'crate2', 0); sack(86.9, 4.9, 0.95, 0.7, 1.45); sack(94.05, 4.2, 0.85, 0.65, 1.8, Z, 'canvas2'); coil(87.1, 3.6, 0.42, 'rope'); bucket(94.2, 2.9); sheet(91.9, 4.6, 0.4, 0.55, 0.5); sheet(92.3, 4.95, 0.4, 0.55, -0.3); wrench(88.5, 3.3, 0.3);

  // ---------- the star map: somebody has lived here for a long time
  { const f = place(87, 18.55, Z - 0.002); box(f, 0, 0, 5.6, 3.1, 0, 0.007, 'rug', 0.002, 0.1); for (const s of [-1, 1]) { box(f, s * 2.55, 0, 0.14, 3.1, 0.005, 0.005, 'bonedim', 0); box(f, s * 2.2, 0, 0.3, 3.1, 0.005, 0.004, 'rug2', 0); } }
  stool(90.4, 19.1); for (const [x, y, t] of [[92.4, 21.35, 0.2], [93, 21.0, -0.4], [92.8, 21.6, 1.2], [82.4, 16.6, 0.5], [83.1, 16.25, 0.1]]) sheet(x, y, 0.5, 0.7, t); sheet(94.7, 21.3, 1.1, 0.75, 0.08);
  for (let i = 0; i < 5; i++) bottle(98.9 + (i % 2) * 0.1, 21.65 - i * 0.24, 1.3, 0.1, 0.06 - i * 0.05, i % 2 ? 'paper' : 'bonedim', 'pit');
  mug(91.4, 21.6); mug(89.9, 17.6, 'red'); crate(place(98.9, 16.0, Z, 0.03), 1.6, 0.8, 0, 0.2, 'crate', 2); crate(place(82.4, 21.5, Z), 1.0, 0.8, 0, 0.15, 'crate2', 4);
  loom([[81.2, 18.6], [82, 18.9], [82.6, 20], [83.3, 20.9]], ['rubber', 'screen2dim', 'rubber'], 0.06); hose([[81.2, 20.6], [82.2, 20.4], [83.4, 21.2]], 0.07, 'gun'); grate(94.4, 16.2, 2.8, 0.5);

  // ---------- the helm: a bridge for twenty officers. Nobody is left to sit there, but the screens still show what they were made to
  /** What is on a screen of w by d. All of it stands still: what blinks is urgent. */
  function screen(f, a, b, w, d, z, kind = floor(rnd() * 7)) {
    box(f, a, b, w + 0.08, d + 0.08, z, 0.014, 'pit', 0.003, 0.04);
    const g = shift(f, a * U, b * U, z + 0.0125), on = (x, y, l, h, key = 'screen', up = 0.0025) => box(g, x * w, y * d, l, h, 0, up, key, 0);
    if (kind === 6) { on(0, 0, w, d, 'well', 0.002); return; }
    on(0, 0, w, d, kind === 5 ? 'screen2' : 'screen3', 0.002);
    if (kind === 0) { const n = max(4, floor(w / 0.1)); for (let i = 0; i < n; i++) { const h = d * (0.15 + 0.6 * abs(sin(i * 0.9 + a * 3))); box(g, ((i + 0.5) / n - 0.5) * w * 0.88, d * 0.42 - h / 2, 0.055, h, 0, 0.003, i % 5 === 2 ? 'screen' : 'screen2', 0); } }
    if (kind === 1) { const q = min(w, d) * 0.42; for (const r of q > 0.25 ? [1, 0.5] : [1]) for (let i = 0, n = round(q * r * 60); i < n; i++) { const m = (i / n) * 2 * PI, x = cos(m) * q * r, y = sin(m) * q * r; box(g, x, y, 0.035, 0.035, 0, 0.003, r === 1 ? 'screen' : 'screen2', 0); } on(0, 0, q * 2, 0.018, 'screen2', 0.003); on(0, 0, 0.018, q * 2, 'screen2', 0.003); for (let i = 0; i < 3; i++) box(g, between(-0.6, 0.6) * q, between(-0.6, 0.6) * q, 0.08, 0.08, 0, 0.004, 'screen', 0); }
    if (kind === 2) { const n = max(3, floor(d / 0.1)); for (let i = 0; i < n; i++) { const l = w * between(0.3, 0.85); box(g, l / 2 - w * 0.44, ((i + 0.5) / n - 0.5) * d * 0.86, l, 0.035, 0, 0.003, i % 4 ? 'screen2' : 'screen', 0); } }
    if (kind === 3) { for (let i = 0; i < 30; i++) { const x = (i / 29 - 0.5) * w * 0.92; box(g, x, sin(i * 0.55 + b) * d * 0.28, w / 28, 0.04, 0, 0.003, 'screen', 0); } for (const y of [-0.3, 0, 0.3]) on(0, y, w * 0.92, 0.014, 'screen2', 0.0025); }
    if (kind === 4) { for (const x of [-0.33, 0, 0.33]) on(x, 0, 0.014, d * 0.9, 'screen2'); for (const y of [-0.3, 0, 0.3]) on(0, y, w * 0.94, 0.014, 'screen2'); for (let i = 0; i < 5; i++) on(between(-0.42, 0.42), between(-0.4, 0.4), 0.06, 0.06, 'screen', 0.004); }
    if (kind === 5) { on(-0.2, 0, w * 0.4, d * 0.66, 'screen3', 0.003); on(0.27, -0.2, w * 0.3, 0.05, 'screen', 0.003); on(0.27, 0.15, w * 0.3, 0.05, 'screen', 0.003); }
  }
  /** Keys in rows, some levers, and a few in color. */
  function keys(f, a, b, w, d, z) { box(f, a, b, w, d, z, 0.008, 'pit', 0.002); const n = floor(w / 0.12), m = max(1, floor(d / 0.12)); for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) if (rnd() < 0.88) box(f, a + ((i + 0.5) / n - 0.5) * w * 0.94, b + ((k + 0.5) / m - 0.5) * d * 0.9, 0.075, 0.075, z + 0.006, 0.012, rnd() < 0.06 ? 'red' : rnd() < 0.12 ? 'bonedim' : rnd() < 0.08 ? 'screen2' : 'gun', 0.003); }
  function levers(f, a, b, n, z) { box(f, a, b, n * 0.17 + 0.06, 0.42, z, 0.012, 'hull', 0.004); for (let i = 0; i < n; i++) { const x = a + (i - (n - 1) / 2) * 0.17; box(f, x, b, 0.035, 0.34, z + 0.011, 0.002, 'pit', 0); box(f, x, b + between(-0.12, 0.12), 0.1, 0.07, z + 0.01, 0.045, i % 3 === 1 ? 'red' : 'bonedim', 0.01); } }
  /** A console along the x of a frame, `l` long and `d` deep, with its people on the side of +y: screens at the back, and keys in front. */
  function console_(f, l, d, h, seats = []) {
    box(f, 0, 0, l, d, 0, h, 'dark', 0.03, 0.08); box(f, 0, -d * 0.28, l - 0.12, d * 0.4, h - 0.004, 0.07, 'hull', 0.02, 0.04);
    let x = -l / 2 + 0.16; while (x < l / 2 - 0.45) { let w = min(pick([0.62, 0.8, 1.05, 1.35]), l / 2 - 0.16 - x); if (l / 2 - 0.16 - x - w < 0.45) w = l / 2 - 0.16 - x; screen(f, x + w / 2, -d * 0.28, w - 0.14, d * 0.31, h + 0.064); x += w; }
    x = -l / 2 + 0.16; while (x < l / 2 - 0.5) { const w = min(pick([0.55, 0.85, 1.1]), l / 2 - 0.16 - x), what = rnd(); if (what < 0.62) keys(f, x + w / 2, d * 0.2, w - 0.1, d * 0.3, h - 0.002); else if (what < 0.8) levers(f, x + w / 2, d * 0.2, max(2, floor((w - 0.14) / 0.17)), h - 0.002); else screen(f, x + w / 2, d * 0.2, w - 0.14, d * 0.26, h - 0.002); x += w; }
    for (const s of seats) chair(shift(f, s * U, (d / 2 + 0.52) * U), 0);
  }
  /** An officer's seat, that looks to -y: worn, and bolted to a rail. */
  function chair(f) { round_(f, 0, 0, 0.3, 0, 0.02, 'gun', 0.005, 12); box(f, 0, -0.02, 0.76, 0.72, 0.05, 0.13, 'cushion', 0.03, 0.12); box(f, 0, 0.36, 0.84, 0.2, 0.05, 0.36, 'dark', 0.03, 0.06); box(f, 0, 0.31, 0.6, 0.1, 0.3, 0.075, 'red', 0.015, 0.02); for (const s of [-1, 1]) box(f, s * 0.45, 0.02, 0.13, 0.56, 0.05, 0.2, 'gun', 0.015, 0.02); }
  // Three rows on the upper side and two on the lower one, with a way to the helm between them. Their people looked to the bow
  for (const [x, y, w, d] of layout.consoles) { const f = looking(x + 1.62, y + d / 2, -PI / 2); console_(f, d, 1.32, 0.5, [-1.3, 0, 1.3]); for (const s of [-1, 1]) box(f, s * (d / 2 - 0.05), 0.42, 0.1, w - 0.1, 0, 0.3, 'red', 0.02); }
  // Along both sides of the hull, and around the bow
  for (const s of [-1, 1]) {
    const Y = (y) => (s < 0 ? y : DEEP - y);
    for (const [x0, x1] of [[120.6, 125.4], [125.5, 131.1], [131.2, 136.4], [136.5, 141.8]]) console_(looking((x0 + x1) / 2, Y(0.44), s < 0 ? 0 : PI), x1 - x0, 0.86, 0.46);
    const at = (t, off) => [142 + 8 * t - off * 0.7071, Y(8 * t + off * 0.7071)];
    for (const [t0, t1] of [[0.06, 0.49], [0.5, 0.93]]) console_(looking(...at((t0 + t1) / 2, 0.46), s < 0 ? -PI / 4 : PI + PI / 4), (t1 - t0) * 11.31, 0.9, 0.48);
  }
  console_(looking(149.52, 11, -PI / 2), 5.4, 0.94, 0.52);
  loom([[120.4, 3.6], [121.6, 4.6], [122, 6], [120.9, 7.4], [119.5, 7.6]], ['rubber', 'gun', 'rubber'], 0.06);
  // Cables from one row to the next, below plates that got lost
  for (const [a, b, y] of [[127.4, 131.2, 4.2], [133.7, 136.7, 5.6], [133.7, 136.7, 16.6]]) loom([[a, y], [a + (b - a) * 0.3, y + 0.35], [a + (b - a) * 0.7, y - 0.3], [b, y]], ['rubber', 'gun', 'rubber'], 0.05);
  loom([[139.2, 16.4], [141, 16.8], [143.2, 18.2], [144.2, 19.0]], ['rubber', 'rubber', 'gun'], 0.06); loom([[139.2, 5.4], [141, 5.0], [143, 3.7], [144.2, 3.0]], ['rubber', 'gun', 'rubber'], 0.06);
  grate(136.4, 7.6, 3, 0.5); grate(136.4, 13.9, 3, 0.5); hatch(141.3, 17.9, 1.3, 1.3); patch(122.2, 13.2, 1.4, 1.1, 0.06); patch(129.3, 5.6, 1.4, 1.2, -0.05);
  mug(134.6, 18.4); mug(128.2, 6.5, 'red'); sheet(129.6, 2.6, 0.45, 0.6, 0.3); sheet(135.3, 3.4, 0.45, 0.6, -0.5); sheet(140.2, 19.6, 0.45, 0.6, 0.9); toolbox(126.6, 20.3, 0.1, 'hull'); wrench(128, 20.2, 0.4);

  // ---------- the engine room: the reactor, and one engine on each side that goes out through the stern
  const { at: [rx, ry], reach } = layout.reactor;
  /** A tube along x or y, from one place to another at height z, that gets thicker and thinner: [[t, radius], ...] in units. */
  const barrel = (a, b, z, rs, key, n = 20) => tube([...G(a), z], [...G(b), z], rs.map(([t, r]) => [t, r * U]), key, n);
  reactor([rx, ry], reach);
  // Hot pipes in the floor, from the reactor to the engines
  for (const s of [-1, 1]) for (const x of [rx - 0.75, rx + 0.75]) { const y0 = s < 0 ? 5.9 : ry + 2.5, d = 2.6, f = place(x, y0 + d / 2, Z); box(f, 0, 0, 0.72, d, 0, 0.004, 'well', 0); box(f, 0, 0, 0.3, d, 0.004, 0.004, 'rod3', 0); box(f, 0, 0, 0.1, d, 0.008, 0.002, 'rod2', 0); for (let i = 0; i < 12; i++) box(f, 0, (i - 5.5) * (d / 12), 0.74, 0.08, 0.004, 0.016, 'floorbar', 0.003); for (const q of [-1, 1]) box(f, q * 0.38, 0, 0.09, d, 0, 0.022, 'dark', 0.004); }
  const [upper, lower, stern] = layout.engines;
  for (const [x, y, w, d] of [upper, lower]) {
    const m = y + d / 2, q = d / 2, z = 0.36;
    box(place(x + w / 2, m), 0, 0, w, d, 0, 0.12, 'dark', 0.02);
    barrel([x, m], [x + w, m], z, [[0, q * 0.8], [0.1, q * 0.9], [0.32, q * 0.97], [0.62, q * 0.97], [0.78, q * 0.8], [0.93, q * 0.7], [1, q * 0.5]], 'hull', 28);
    for (const [a, b, k, key] of [[0.35, 0.8, 0.96, 'gun'], [1.0, 1.25, 1, 'dark'], [2.3, 2.75, 1.03, 'red'], [4.75, 5.15, 1.02, 'dark'], [6.6, 6.95, 0.86, 'red']]) barrel([x + a, m], [x + b, m], z, [[0, q * k * 0.95], [0.15, q * k], [0.85, q * k], [1, q * k * 0.95]], key, 28);
    for (let i = 0; i < 9; i++) barrel([x + 2.95 + i * 0.19, m], [x + 3.05 + i * 0.19, m], z, [[0, q * 1.0], [1, q * 1.0]], i % 2 ? 'gun' : 'dark', 28); // Ribs that cool it
    for (const a of [1.4, 1.72, 2.04]) barrel([x + a, m], [x + a + 0.13, m], z, [[0, q * 0.965], [1, q * 0.965]], a === 1.4 ? 'rod2' : 'rod3', 28); // It is hot behind the slits
    for (const s of [-1, 1]) { barrel([x + 0.2, m + s * q * 0.8], [x + w - 0.6, m + s * q * 0.8], 0.42, [[0, 0.1], [1, 0.1]], s > 0 ? 'air' : 'cable', 8); for (const a of [1.1, 3.6, 5.6]) box(place(x + a, m + s * q * 0.84), 0, 0, 0.3, 0.32, 0.1, 0.42, 'gun', 0.02); }
    box(place(x + 5.9, m, z + q * 0.82 * U), 0, 0, 1.1, 0.7, 0, 0.07, 'bare', 0.015, 0.1); screen(place(x + 5.9, m, z + q * 0.82 * U + 0.068), 0, 0, 0.62, 0.36, 0, 0);
  }
  { // Three pipes from the reactor through the stern, held by collars
    const [x, y, w, d] = stern; box(place(x + w / 2, y + d / 2), 0, 0, w, d, 0, 0.1, 'dark', 0.02);
    for (const [o, r, key] of [[-0.62, 0.34, 'bare'], [0, 0.3, 'hose'], [0.62, 0.34, 'bare']]) { barrel([x, y + d / 2 + o], [x + w, y + d / 2 + o], 0.27, [[0, r], [1, r]], key, 14); }
    for (const a of [0.35, 1.45, 2.55]) box(place(x + a, y + d / 2), 0, 0, 0.3, d, 0.05, 0.42, a > 1 && a < 2 ? 'red' : 'gun', 0.03, 0.1);
  }
  // Desks with dials along the hull, pipes with valves, and what is needed for repairs
  console_(looking(3.1, 0.44, 0), 5, 0.86, 0.46); console_(looking(3.1, 21.56, PI), 5, 0.86, 0.46);
  for (const [y, s] of [[0.36, 1], [21.64, -1]]) { pipe(5.8, 10.8, y, 0.3, s > 0 ? 'cable' : 'bare', 0.16, 8.2); hose([[10.6, y + s * 0.5], [10.2, y + s * 1.6], [10.5, y + s * 3], [10.7, y + s * 4.4]], 0.11, 'hose'); }
  for (const [y, s] of [[7.5, -1], [14.5, 1]]) { const f = place(10.62, y + s * 1.5, Z, PI / 2); box(f, 0, 0, 2.2, 0.62, 0, 0.16, 'dark', 0.02, 0.06); for (let i = 0; i < 5; i++) { round_(f, (i - 2) * 0.4, 0, 0.15, 0.158, 0.05, 'gun', 0.01, 10); round_(f, (i - 2) * 0.4, 0, 0.09, 0.207, 0.012, i === 3 ? 'pit' : 'bonedim', 0.003, 10); } }
  grate(0.5, 6.6, 2.4, 0.6); grate(0.5, 14.8, 2.4, 0.6); grate(2, 1.9, 5, 0.6); grate(2, 19.5, 5, 0.6); hatch(9.3, 4.2, 1.4, 1.4); patch(9.2, 18, 1.5, 1.3, 0.04);
  loom([[8.2, 20.9], [8.8, 20], [8.5, 19], [7.6, 18.2]], ['rubber', 'gun', 'rubber'], 0.05); loom([[8.2, 1.1], [8.9, 2], [8.4, 3.2], [7.6, 4]], ['rubber', 'gun', 'rubber'], 0.05);
  toolbox(1.2, 9.3, 0.15); wrench(2.2, 8.7, 0.7); wrench(2.5, 9.0, 0.5, 0.5); bucket(0.6, 13.4); coil(1.6, 13.5, 0.45, 'rope'); sack(9.9, 20.9, 0.9, 0.7, 0.3); mug(5.9, 1.3); stool(6.6, 20.6); sheet(4.6, 1.7, 0.45, 0.6, 0.4);
}
