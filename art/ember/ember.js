// The Ember, the small ship for a crew of three: what of it is its own. It is built by ../cinder/cinder.js, out of the same plates, paint and light as the Cinder.
// Short and broad where the Cinder is long and slim: two large engines close to the hull, thick shoulders before and behind its guns, and a short forked bow.
// x and y of the layout are units of the game, X and G turn them into places. Heights and widths in here are Blender's, where a unit is 0.42.

/** Its outside. `kit` has the helpers of cinder.js, and `lid(true)` begins what comes off with the roof. */
export function emberHull(kit) {
  const { block, tube, loft, plate, spot, shift, world, frame, rect, disk, both, prof, rnd, pick, turret, unit, X, G, U, GUNS, NOZZLES, WIDE, DEEP, tones, lid } = kit;
  const { PI, cos, sin, round, abs } = Math;
  const around = (y0, z0, w, h, s) => disk(1, 8, PI / 8).map(([a, b]) => [(y0 + a * w) * s, z0 + b * h]);

  const main = loft([
    [X(-11), prof(4.6, 1.05, 0.4, -0.9, -2.0, 0.84)], [X(-2), prof(5.65, 0.93, 0.35, -1, -2.4, 0.885)], [X(42), prof(5.75, 0.93, 0.35, -1, -2.5, 0.88)],
    [X(62), prof(5.55, 0.93, 0.35, -0.8, -2.0, 0.915)], [X(70), prof(4.9, 0.9, 0.3, -0.7, -1.7, 0.9)], [X(80), prof(2.6, 0.7, 0.2, -0.6, -1.3, 0.8)],
  ], ['hull', 'hull', 'hull', 'dark', 'dark', 'dark', 'hull', 'hull']);
  const redAt = (x) => { const u = x / U + WIDE / 2; return u < 4 || GUNS.some((g) => abs(g.pivot[0] - u) < 7) || u > 60; };
  both((s) => {
    const [slope, side, low] = s > 0 ? [1, 2, 3] : [7, 6, 5];
    plate(main, slope, X(-10), X(67), 1, (x) => (redAt(x) ? (rnd() < 0.85 ? 'red' : 'dark') : pick(tones)), { thick: [0.03, 0.09], long: [0.8, 2.2], skip: 0.08, lights: 0.16, fill: 0.86, busy: 0.6 });
    plate(main, side, X(-10), X(72), 2, tones, { lights: 0.5, thick: [0.04, 0.14] });
    plate(main, low, X(-10), X(72), 3, ['dark', 'dark', 'bare', 'hull'], { thick: [0.03, 0.12], skip: 0.3, long: [0.8, 2.6] });
  });
  plate(main, 0, X(-10.5), X(-1.6), 5, () => 'red', { long: [1.2, 2.4], skip: 0.1 });

  // Its shoulders: armor in front of and behind each gun, lower than the gun so that it can turn over them
  both((s) => {
    const S = (x, out, z) => [X(x), [[4.95, z], [out - 0.45, z], [out, z - 0.4], [out - 0.1, z - 1.2], [5.2, z - 1.7], [4.95, z - 1.2]].map(([a, b]) => [a * s, b])];
    for (const [parts, from, to] of [[[S(47.5, 5.85, 0.62), S(50, 6.55, 0.72), S(58, 6.45, 0.7), S(66.5, 5.45, 0.5)], 50.1, 65.5], [[S(20, 5.75, 0.5), S(25, 6.45, 0.7), S(33.5, 6.55, 0.72), S(36.5, 5.85, 0.62)], 20.8, 35.8]]) {
      const h = loft(parts, ['red', 'red', 'hull', 'dark', 'dark', 'dark']);
      plate(h, 0, X(from), X(to), 2, (x, r) => (r === 1 && rnd() < 0.8 ? 'red' : pick(tones)), { fill: 0.88, busy: 0.7, long: [0.7, 1.7] }); plate(h, 1, X(from), X(to), 1, () => 'red', { fill: 0.84, busy: 0.6, long: [0.7, 1.8] }); plate(h, 2, X(from), X(to), 1, tones, { lights: 0.5 });
      for (let i = 0; i < 4; i++) { const f = spot(h, 1, X(from > 40 ? 60 + i * 1.25 : 23.5 + i * 1.25), 0.5); block(shift(f, 0, 0, 0.09), [[-0.2, -f.len * 0.42], [0.04, -f.len * 0.42], [0.2, f.len * 0.42], [-0.04, f.len * 0.42]], 0.03, 'bone', 0.01); }
    }
  });
  // Where the guns stand: round shelves on the side of the hull, as on the Cinder. The game draws the guns
  for (const { pivot } of GUNS) {
    const [gx, gy] = G(pivot), s = gy > 0 ? 1 : -1, w = world(gx, gy, 0);
    block(shift(w, 0, 0, -0.5), [[-3.6, -s * 0.5], [-2.0, s * 1.25], [-1.1, s * 2.05], [1.1, s * 2.05], [2.0, s * 1.25], [3.6, -s * 0.5]].map(([a, b]) => [a * U, b * U]), 1.38, 'hull', 0.1);
    block(shift(w, 0, 0, 0.88), disk(1.85 * U, 28), 0.06, 'dark', 0.03); block(shift(w, 0, 0, 0.94), disk(1.6 * U, 28), 0.03, 'pit', 0.005);
    for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 2 * PI; block(shift(w, cos(a) * 1.72 * U, sin(a) * 1.72 * U, 0.94), disk(0.06 * U, 6), 0.03, 'edge', 0.005); }
  }

  // The bow: two short prongs that bend in towards each other
  both((s) => {
    const P = (x, inn, o, zt, zs, zl, zb) => { const w = o - inn; return [X(x), [[inn, zt], [inn + w * 0.62, zt], [o, zs], [o, zl], [inn + w * 0.6, zb], [inn, zb]].map(([a, b]) => [a * s, b])]; };
    const h = loft([P(64, 1.7, 5.45, 0.9, 0.35, -0.75, -1.9), P(74, 1.75, 5.35, 0.95, 0.35, -0.7, -1.8), P(84, 1.8, 4.75, 0.85, 0.3, -0.62, -1.4), P(93, 1.65, 3.85, 0.6, 0.18, -0.5, -1.0), P(100, 1.35, 2.75, 0.3, 0.02, -0.38, -0.6), P(103.5, 1.2, 1.85, 0.08, -0.08, -0.3, -0.4)], ['hull', 'hull', 'hull', 'dark', 'dark', 'dark']);
    plate(h, 0, X(79), X(102), 2, (x) => (x > X(92) ? 'red' : 'hull'), { lights: 0.1, long: [1, 2.6] });
    plate(h, 1, X(72), X(102), 2, (x, r) => (r === 0 ? 'red' : pick(tones)), { thick: [0.03, 0.1], long: [0.7, 1.9] });
    plate(h, 2, X(72), X(102), 2, tones, { lights: 0.4 }); plate(h, 3, X(72), X(100), 3, ['dark', 'bare', 'dark'], { skip: 0.22 }); plate(h, 5, X(81), X(100), 2, ['dark', 'gun'], { skip: 0.3 });
    for (let x = 92.5; x < 99; x += 2) { const f = spot(h, 1, X(x), 0.5); block(shift(f, 0, 0, 0.1), [[-0.34, -f.len * 0.42], [0.02, -f.len * 0.42], [0.34, f.len * 0.42], [-0.02, f.len * 0.42]], 0.04, 'bone', 0.012); }
    // A cheek that lies over it
    const c = loft([P(75.5, 3.3, 5.75, 1.0, 0.5, -0.6, -1.1), P(81, 3.3, 5.4, 1.02, 0.5, -0.6, -1.1), P(88, 3.15, 4.6, 0.84, 0.36, -0.5, -0.8), P(91, 3.2, 4.0, 0.66, 0.22, -0.4, -0.6)], ['red', 'red', 'hull', 'dark', 'dark', 'dark']);
    plate(c, 0, X(76), X(90), 2, () => 'red', { fill: 0.88, busy: 0.7 }); plate(c, 1, X(76), X(90), 1, () => 'red', { fill: 0.86, busy: 0.7 }); plate(c, 2, X(76), X(90), 2, tones, { lights: 0.5 });
  });
  // Between them, what is left of a ram: a beam with rings, and a claw at its end
  {
    const [a, b, z] = [X(78), X(92), -0.15];
    tube([a, 0, z], [b, 0, z], [[0, 1.2], [0.3, 1.15], [0.31, 0.85], [1, 0.7]], 'gun', 18, 'pit');
    for (let i = 0; i < 6; i++) { const x = a + 0.35 + i * 0.92, r = i < 2 ? 1.27 : 0.97 - i * 0.015; tube([x, 0, z], [x + 0.42, 0, z], [[0, r * 0.94], [0.15, r], [0.85, r], [1, r * 0.94]], i % 3 === 1 ? 'red' : 'dark', 18); }
    tube([b - 0.05, 0, z], [b + 0.75, 0, z], [[0, 0.8], [0.3, 0.92], [0.85, 0.88], [1, 0.7]], 'bare', 8, 'pit');
    for (const x of [82, 90]) block(world(X(x), 0, -0.9), rect(0.8, 4.2), 0.4, 'dark', 0.05);
  }

  // ---------- engines: a block at the stern, and a large one on each side
  const nozzle = (x, y, z, r) => { tube([x, y, z], [x - 1.25 * r, y, z], [[0, r * 0.8], [0.35, r * 0.93], [0.9, r * 1.02], [1, r * 0.98]], 'gun', 24, 'pit'); for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * PI; tube([x - 0.2, y + cos(a) * r * 0.98, z + sin(a) * r * 0.98], [x - 1.2 * r, y + cos(a) * r * 1.08, z + sin(a) * r * 1.08], [[0, 0.08], [1, 0.055]], 'dark', 6); } tube([x - 1.24 * r, y, z], [x - 1.29 * r, y, z], [[0, r * 0.82], [1, r * 0.76]], 'drive', 26); NOZZLES.push({ x: round((x - 1.29 * r) / U * 100 + WIDE * 50) / 100, y: round((DEEP / 2 - y / U) * 100) / 100, half: round(r / U * 100) / 100 }); };
  const E = loft([[X(-25), prof(3.0, 1.5, 0.7, -0.8, -1.8, 0.66, 0.6)], [X(-22.5), prof(3.5, 1.8, 0.9, -0.95, -2.1, 0.66, 0.6)], [X(-14), prof(3.9, 1.85, 0.95, -1.0, -2.2, 0.66, 0.6)], [X(-8.5), prof(3.8, 1.4, 0.7, -0.9, -2.0, 0.7, 0.6)]], 'dark');
  for (const k of [0, 1, 2, 3, 4, 5, 6, 7]) plate(E, k, X(-24.6), X(-9), k % 4 === 0 ? 4 : 2, ['dark', 'dark', 'hull'], { long: [0.9, 2.2], thick: [0.04, 0.16], lights: 0.05 });
  for (let i = 0; i < 6; i++) block(world(X(-20.5) + i * 0.56, 0, 1.82), rect(0.2, 2.2, 0.05), 0.24, i % 3 === 0 ? 'red' : 'gun', 0.03);
  for (const y of [-1.45, 1.45]) nozzle(X(-24.6), y, -0.1, 1.1);
  both((s) => {
    const Y = 6.35, P = (x, r) => [X(x), around(Y, -0.2, r, r, s)];
    const pod = loft([P(-29, 1.45), P(-25, 1.85), P(-10, 1.95), P(2, 1.62), P(10, 1.1), P(14.5, 0.55)], 'hull', { cap: 'red' });
    for (let k = 0; k < 8; k++) plate(pod, k, X(-28), X(12.5), 1, (x) => (x > X(-5) ? 'red' : pick(tones)), { fill: 0.9, long: [0.7, 1.8], thick: [0.03, 0.1], lights: 0.12 });
    for (const x of [-23.5, -21.2, -18.9]) tube([X(x), s * Y, -0.2], [X(x + 1.2), s * Y, -0.2], [[0, 1.98], [0.2, 2.08], [0.8, 2.08], [1, 1.98]], x === -21.2 ? 'red' : 'dark', 8);
    nozzle(X(-28.6), s * Y, -0.2, 1.42);
    const w = (y0, y1, a, b, c, d) => [[y0, a], [y1, b], [y1, c], [y0, d]].map(([y, z]) => [y * s, z]);
    const wing = loft([[X(-22), w(2.9, 5.4, 0.3, 0.3, -0.6, -0.7)], [X(-12), w(3.2, 5.4, 0.7, 0.5, -0.7, -0.9)], [X(-7), w(3.4, 5.2, 0.5, 0.2, -0.5, -0.7)]], 'dark');
    plate(wing, 0, X(-21.5), X(-7.5), 2, tones, { long: [0.6, 1.4] });
    // Swept fins, the upper one long
    const fin = (y0, z0, dy, dz, l, key) => { const f = frame([X(-10), s * y0, z0], [1, 0, 0], unit([0, s * dy, dz])); block(shift(f, 0, 0, -0.09), [[2.6, 0], [-2.8, 0], [-6.4, l], [-4.6, l], [-1.6, l * 0.45]], 0.18, key, 0.05); for (let i = 0; i < 5; i++) block(shift(f, -1.9 - i * 0.58, l * (0.18 + i * 0.12), 0.09), rect(1.1, 0.09), 0.03, 'pit', 0.004); block(shift(f, -5.2, l * 0.93, 0.09), rect(1.2, 0.22), 0.04, 'bone', 0.01); };
    fin(7.6, 0.9, 0.85, 0.5, 3.3, 'red'); fin(7.7, -1.3, 0.8, -0.6, 2.2, 'hull');
    // Small wings at its shoulders, that point ahead
    { const f = frame([X(57), s * 6.2, 0.1], [1, 0, 0], unit([0, s, 0.1])); block(shift(f, 0, 0, -0.07), [[1.5, 0], [-1.5, 0], [0.7, 1.55], [2.3, 1.55]], 0.14, 'red', 0.04); block(shift(f, 1.42, 1.38, 0.07), rect(1.3, 0.16), 0.03, 'bone', 0.008); for (const o of [0.5, 0.85]) block(shift(f, 0.1 + o * 0.95, o, 0.07), rect(0.9, 0.07), 0.02, 'pit', 0.003); }
  });
  // Below: a keel
  {
    const keel = loft([[X(4), prof(1.7, -2.1, -2.4, -2.9, -3.2, 0.9, 0.6)], [X(24), prof(2.2, -2.3, -2.6, -3.3, -3.7, 0.9, 0.6)], [X(54), prof(1.2, -2.0, -2.2, -2.5, -2.7, 0.9, 0.6)]], 'dark');
    both((s) => { plate(keel, s > 0 ? 2 : 6, X(5), X(53), 1, ['bare', 'dark', 'hull'], { lights: 0.6 }); plate(keel, s > 0 ? 3 : 5, X(5), X(53), 1, ['dark', 'red'], {}); });
  }

  // ---------- the roof, which comes off
  lid(true);
  const roof = loft([[X(-3), prof(5.0, 1.5, 1.1, 0.9, 0.7, 0.88)], [X(38), prof(5.1, 1.6, 1.1, 0.9, 0.7, 0.88)], [X(62), prof(5.0, 1.4, 1.05, 0.9, 0.7, 0.88)], [X(69), prof(4.4, 1.3, 1.0, 0.85, 0.7, 0.86)], [X(78), prof(2.4, 1.05, 0.85, 0.75, 0.6, 0.8)]], 'hull');
  plate(roof, 0, X(-2.5), X(76.5), 6, (x, r) => (r < 1 || r > 4 ? (redAt(x) ? 'red' : 'hull') : r === 1 || r === 4 ? 'hull' : 'dark'), { long: [1.2, 3.4], thick: [0.03, 0.09], skip: 0.2, busy: 0.4, lights: 0.12, fill: 0.95 });
  both((s) => plate(roof, s > 0 ? 1 : 7, X(-2.5), X(70), 1, ['hull', 'hull', 'dark'], { fill: 0.8, lights: 0.35, long: [1.2, 3] }));
  // A red back on each side of the main cannon
  const back = (sections) => { const h = loft(sections, ['red', 'red', 'hull', 'dark', 'dark', 'dark', 'hull', 'red']), a = h.x0 + 0.2, b = h.x1 - 0.2; plate(h, 0, a, b, 2, () => 'red', { lights: 0.05, busy: 0.4, long: [1.2, 3] }); both((s) => { plate(h, s > 0 ? 1 : 7, a, b, 1, () => (rnd() < 0.85 ? 'red' : 'dark'), { fill: 0.88, lights: 0.3, long: [0.8, 2] }); plate(h, s > 0 ? 2 : 6, a, b, 1, ['dark', 'hull'], { lights: 0.5 }); }); return h; };
  back([[X(-6), prof(2.0, 2.1, 1.8, 1.5, 1.2, 0.62)], [X(3), prof(2.6, 2.6, 2.0, 1.5, 1.2, 0.6)], [X(27.5), prof(2.5, 2.3, 1.85, 1.5, 1.2, 0.6)]]);
  const fore = back([[X(48.5), prof(2.3, 2.1, 1.8, 1.45, 1.1, 0.62)], [X(58), prof(2.0, 1.95, 1.65, 1.35, 1.0, 0.62)], [X(68), prof(1.2, 1.5, 1.35, 1.2, 1.0, 0.6)]]);
  both((s) => { for (let x = 51; x < 58; x += 1.8) { const f = spot(fore, s > 0 ? 1 : 7, X(x), 0.5); block(shift(f, 0, 0, 0.09), [[-0.26, -f.len * 0.34], [0.05, -f.len * 0.34], [0.26, f.len * 0.34], [-0.05, f.len * 0.34]], 0.03, 'bone', 0.008); } });
  // The main cannon on its ring
  { const c = world(X(38), 0, 1.55); block(c, disk(4.9 * U, 40), 0.22, 'dark', 0.06); block(shift(c, 0, 0, 0.22), disk(4.35 * U, 40), 0.06, 'pit', 0.01); for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI; block(shift(c, cos(a) * 4.6 * U, sin(a) * 4.6 * U, 0.2), disk(0.13 * U, 6), 0.05, 'edge', 0.01); } turret(shift(c, 0, 0, 0.26), 2.7, 0, 2); }
  // A low tower behind it
  const cx = X(14), T = (l, w, z, h, sweep, key) => loft([[cx - l / 2, prof(w * 0.8, z + h * 0.9, z + h * 0.5, z, z - 0.1, 0.7, 0.9)], [cx + l * 0.2, prof(w, z + h, z + h * 0.55, z, z - 0.1, 0.7, 0.9)], [cx + l / 2, prof(w * 0.62, z + h * (1 - sweep), z + h * 0.3, z, z - 0.1, 0.7, 0.9)]], key);
  [T(6.6, 2.0, 2.35, 0.9, 0.55, 'hull'), T(4.6, 1.6, 3.2, 0.8, 0.45, 'red'), T(3.0, 1.75, 3.95, 0.5, 0.3, 'dark')].forEach((t, i) => {
    both((s) => { plate(t, s > 0 ? 1 : 7, t.x0 + 0.1, t.x1 - 0.1, 1, i === 1 ? ['red', 'red', 'hull'] : ['hull', 'dark'], { fill: 0.8, long: [0.5, 1.2], thick: [0.02, 0.06], lights: 0.2 }); for (let x = t.x0 + 0.2; x < t.x1 - 0.15; x += 0.14) if (rnd() < 0.7) block(spot(t, s > 0 ? 2 : 6, x, 0.4), rect(0.08, 0.06), 0.02, 'window', 0.002); });
    plate(t, 0, t.x0 + 0.1, t.x1 - 0.1, 2, ['hull', 'dark', 'bare'], { long: [0.5, 1.4], thick: [0.02, 0.06] });
  });
  for (const s of [-1, 1]) block(frame([cx + 1.05, s * 0.75, 4.35], [-0.35, s, 0], [0.4, 0, 1]), rect(1.0, 0.13), 0.06, 'white', 0.006);
  for (const [x, y, h] of [[-0.9, 0.5, 1.8], [-1.2, -0.6, 1.2]]) tube([cx + x, y, 4.3], [cx + x - 0.15, y, 4.4 + h], [[0, 0.06], [0.5, 0.035], [1, 0.015]], 'gun', 6);
  lid(false);
}

/** Its rooms, on the deck of layout.json. `kit` has the helpers of cinder.js, and `kit.arrange` gets those of clutter.js. */
export function emberRooms(kit, furnish, layout) {
  const { ring, block, tube, disk, G, U, FLOOR, INNER, HIGH, top0, at, put, disc, stripes, cable, tiles, room, lamp, DECK, DEEP } = kit;
  const { PI, cos, sin, max } = Math;
  const { rooms, walls, guns, posts, crates, bench, stairs, extinguishers, reactors, consoles } = layout;
  const upper = (y) => y < DEEP / 2;

  // Floors: rust for the engines, bare plates in the airlock, brown around the guns, blue for the helm
  room(rooms.engine, ['heat1', 'heat2', 'heat2'], 1.95, 2); room([14, 7.5, 15, 14.5], ['deck3'], 1, 7); room([56, 7.5, 57, 14.5], ['deck3'], 1, 7); room(rooms.helm, ['helm1', 'helm2', 'helm2']);
  room(rooms.airlock, ['deck3', 'deck'], 1.75, 1.6); room([18.5, 6.5, 24.5, 7.5], ['deck3'], 2, 1);
  room([15, 7.5, 28, 14.5], ['deck3', 'deck3', 'deck'], 2.6, 1.75); room([15, 14.5, 28, 22], ['dust1', 'dust2', 'dust2'], 2.15, 1.9); room([28, 7.5, 56, 14.5], ['deck3', 'deck3', 'deck'], 2.8, 1.75);
  room([29, 0, 56, 7.5], ['gun1', 'gun1', 'gun2'], 2.15, 1.9); room([28, 14.5, 56, 22], ['gun1', 'gun1', 'gun2'], 2.15, 1.9);
  // Doors: striped sills between posts. The game slides the doors to the engines and to the helm
  for (const x of [14, 56]) { stripes(x + 0.2, 7.7, 0.6, 6.6, 9); for (const y of [6.8, 14.5]) put(x, y, 1, 0.7, INNER, 0.08, 'gun', 0.025); }
  stripes(18.7, 6.7, 5.6, 0.6, 7); for (const x of [17.8, 24.5]) put(x, 6.5, 0.7, 1, INNER, 0.08, 'gun', 0.025);
  // Warm pipes along the walls
  for (const [x, y, w, d] of [[15.3, 7.58, 2.4, 0.08], [25.3, 7.58, 3.4, 0.08], [15.06, 14.9, 0.08, 6], [55.86, 1.6, 0.08, 5], [55.86, 15.4, 0.08, 5], [29.06, 1.6, 0.08, 5]]) put(x, y, w, d, top0, 0.012, 'glowline', 0);

  const stand = (p) => { disc(p, 1.5, top0, 0.012, 'dark'); ring(p, 1.28, 1.42, top0 + 0.012, 0.008, 'bonedim'); };
  // Where a crate goes: a square sunk into the floor, with a frame and arrows in old paint
  const pad = ([x, y]) => { const r = 1.25; put(x - r - 0.2, y - r - 0.2, 2 * r + 0.4, 2 * r + 0.4, top0, 0.014, 'dark', 0.004); put(x - r, y - r, 2 * r, 2 * r, top0 + 0.014, 0.004, 'pit', 0); for (let i = 0; i < 7; i++) put(x - r + 0.16 + i * 0.33, y - r + 0.12, 0.2, 2 * r - 0.24, top0 + 0.018, 0.012, 'floorbar', 0.003);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { put(x + a * (r + 0.05) - 0.4 + (a < 0 ? 0.3 : -0.3), y + b * (r + 0.05) - 0.1, 0.8, 0.2, top0 + 0.014, 0.03, 'bonedim', 0.005); put(x + a * (r + 0.05) - 0.1, y + b * (r + 0.05) - 0.4 + (b < 0 ? 0.3 : -0.3), 0.2, 0.8, top0 + 0.014, 0.03, 'bonedim', 0.005); } };
  Object.values(crates).forEach(pad);

  // The guns: where to stand, the arm of the gun in the wall, and shells along the hull
  for (const { pivot: [x], stand: p } of guns) {
    const up = upper(p[1]), Y = (y, d) => (up ? y : DEEP - y - d);
    stand(p); put(x - 1.3, Y(-1, 1), 2.6, 1, HIGH + 0.02, 0.1, 'gun', 0.05); put(x - 0.9, Y(0, 0.45), 1.8, 0.45, 0, 0.55, 'gun', 0.05); put(x - 0.6, Y(0.08, 0.24), 1.2, 0.24, 0.55, 0.012, 'screen', 0);
    for (const s of up ? [-1, 1] : [-1]) { const x0 = x + s * 4.4 - 1.7; put(x0, Y(0, 0.75), 3.4, 0.75, 0, 0.2, 'dark', 0.03); for (let i = 0; i < 7; i++) { const [a, b] = G([x0 + 0.3 + i * 0.46, Y(0.38, 0)]); tube([a, b, 0.2], [a, b, 0.52], [[0, 0.07], [0.7, 0.07], [1, 0.02]], i % 4 === 3 ? 'red' : 'bone', 10); } }
  }

  // The rack for three extinguishers. It is empty, because the game draws the ones that people can take in front of it
  { const [x, y, w, d] = extinguishers, n = 3, l = w / n; put(x, y, w, d, 0, 0.12, 'dark', 0.03); put(x, y, w, 0.2, 0, 0.62, 'gun', 0.03); for (let i = 0; i <= n; i++) put(x + i * l - (i ? (i === n ? 0.16 : 0.08) : 0), y + 0.1, 0.16, d - 0.15, 0.1, 0.34, 'red', 0.02);
    for (let i = 0; i < n; i++) { const m = x + (i + 0.5) * l; put(m - 0.55, y + 0.3, 1.1, d - 0.42, 0.12, 0.01, 'pit', 0); for (const s of [-1, 1]) put(m + s * 0.42 - 0.06, y + 0.2, 0.12, 0.6, 0.12, 0.2, 'edge', 0.02); put(m - 0.42, y + 0.2, 0.84, 0.1, 0.12, 0.2, 'edge', 0.02); } }

  // The airlock: stripes around its floor, and a hatch in the hull that crates come through
  { const [x0, y0, x1, y1] = rooms.airlock; stripes(x0 + 0.2, y0 + 0.25, x1 - x0 - 0.4, 0.5, 14); for (const x of [x0 + 0.2, x1 - 0.6]) stripes(x, y0 + 0.9, 0.4, y1 - y0 - 1.1, 7);
    put(x0 + 3.4, -1, 6.2, 1, HIGH + 0.02, 0.05, 'dark', 0.03); for (const s of [0, 1]) put(x0 + 3.6 + s * 2.95, -0.85, 2.85, 0.7, HIGH + 0.07, 0.04, 'red', 0.02); for (const x of [x0 + 3, x0 + 9.6]) { put(x, -1, 0.4, 1.3, HIGH + 0.02, 0.12, 'gun', 0.03); put(x + 0.12, 0.02, 0.16, 0.16, HIGH + 0.14, 0.012, 'signal', 0); } }

  // The bench for all guns: a press that takes the crate's parts, a screen, a vice, and barrels to put in
  { const [x, y, w, d] = bench; put(x, y, w, d, 0, 0.42, 'dark', 0.05); put(x + 0.15, y + 0.12, w - 0.3, d - 0.3, 0.42, 0.015, 'gun', 0.005);
    put(x + 3.6, y - 0.05, 2.8, d, 0.42, 0.3, 'red', 0.04); put(x + 3.9, y + 0.12, 2.2, d - 0.5, 0.72, 0.03, 'dark', 0.01); for (let i = 0; i < 5; i++) put(x + 4.05 + i * 0.4, y + 0.24, 0.22, d - 0.78, 0.75, 0.01, 'glowline', 0);
    put(x + 6.8, y + 0.2, 2.9, 0.78, 0.435, 0.02, 'well', 0); put(x + 6.95, y + 0.28, 1.6, 0.62, 0.455, 0.01, 'screen2', 0); put(x + 7.1, y + 0.55, 1.3, 0.06, 0.465, 0.004, 'screen', 0); put(x + 7.7, y + 0.38, 0.06, 0.42, 0.465, 0.004, 'screen', 0); put(x + 8.7, y + 0.28, 0.85, 0.62, 0.455, 0.01, 'screen3', 0);
    put(x + 0.4, y + 0.2, 0.9, 0.6, 0.435, 0.14, 'bare', 0.03); put(x + 0.78, y + 0.1, 0.14, 0.8, 0.5, 0.12, 'edge', 0.02);
    for (let i = 0; i < 3; i++) { const [a, b] = G([x + 1.7, y + 0.32 + i * 0.26]), [c] = G([x + 3.4, 0]); tube([a, b, 0.5], [c, b, 0.5], [[0, 0.05], [0.7, 0.05], [0.72, 0.036], [1, 0.036]], i === 1 ? 'bone' : 'bare', 10, 'pit'); } }

  // The console for the power, at the wall next to a reactor: three columns of lights, one for the guns, one for the engines and one for the shields, and a lever below each. Two thick cables go to the reactor
  { const { stand: p, console: [x, y, w, d] } = posts.power; stand(p); cable([[x + 0.3, y + 0.35], [7.5, y + 0.35]]); cable([[x + 0.3, y + d - 0.35], [7.5, y + d - 0.35]]);
    put(x, y, w, d, 0, 0.46, 'dark', 0.05); put(x + 0.42, y + 0.16, w - 0.56, d - 0.32, 0.46, 0.012, 'well', 0); for (const s of [0, d - 0.12]) put(x + 0.05, y + s, w - 0.1, 0.12, 0.46, 0.05, 'red', 0.02);
    for (let i = 0; i < 3; i++) { const m = y + d * (i + 0.5) / 3; for (let k = 0; k < 4; k++) put(x + 0.54 + k * 0.19, m - 0.36, 0.12, 0.72, 0.472, 0.01, k < 2 ? 'glowline' : 'pit', 0); put(x + 0.1, m - 0.06, 0.24, 0.12, 0.46, 0.09, 'bone', 0.02); put(x + 0.06, m - 0.2, 0.08, 0.4, 0.55, 0.05, 'red', 0.02); } }
  // The repair station, between the reactors: a console with the ship on its screen
  { const { stand: p, console: [x, y, w, d] } = posts.repair; stand(p); put(x, y, w, d, 0, 0.46, 'dark', 0.05); put(x + 0.12, y + 0.2, 0.95, d - 0.4, 0.46, 0.012, 'well', 0); put(x + 0.2, y + 0.3, 0.8, d - 0.6, 0.472, 0.01, 'screen2', 0); put(x + 0.5, y + 0.6, 0.2, d - 1.2, 0.482, 0.004, 'screen', 0); for (const q of [0.35, 0.62]) for (const s of [-1, 1]) put(x + 0.56, y + d / 2 + s * q - 0.05, 0.36, 0.1, 0.482, 0.004, 'screen', 0); for (let i = 0; i < 6; i++) put(x + 1.2, y + 0.3 + i * 0.45, 0.24, 0.32, 0.46, 0.02, i % 3 === 1 ? 'bone' : 'gun', 0.006); }

  // The helm: a round place at the wheel
  disc(posts.helmsman.stand, 2.8, top0, 0.01, 'dark'); ring(posts.helmsman.stand, 2.5, 2.65, top0 + 0.01, 0.008, 'bonedim');

  // The stairs to the main cannon, which go up to the left, in the middle of the hall: a rail on both sides
  { const { at: [x, y, w, d], rail } = stairs, n = 9, l = w / n, tones = ['bare', 'wall', 'wall', 'hull', 'hull', 'hull', 'deck3', 'deck3', 'deck']; put(x, y, w, d, top0, 0.02, 'well', 0);
    for (let i = 0; i < n; i++) { const z = 0.06 + ((n - 1 - i) / n) * 0.74; put(x + i * l, y + 0.06, l, d - 0.12, 0, z, tones[i], 0.012); put(x + (i + 1) * l - 0.14, y + 0.12, 0.12, d - 0.24, z, 0.012, 'bonedim', 0.002); }
    for (const r of [y - rail, y + d]) { put(x - rail, r, w + rail, rail, 0, INNER, 'gun', 0.03); for (let i = 0; i < 5; i++) put(x + 0.2 + i * 1.25, r + 0.06, 0.9, rail - 0.12, INNER, 0.03, i % 2 ? 'bare' : 'red', 0.01); put(x + w - 0.45, r - 0.06, 0.45, rail + 0.12, 0, INNER + 0.1, 'bone', 0.03); }
    put(x - rail, y, rail, d, 0, INNER, 'gun', 0.03); stripes(x + w + 0.12, y + 0.1, 0.5, d - 0.2, 5); }

  furnish({ ...kit, arrange: (things) => clutter(things, layout) }, layout);

  // Lamps: warm at the reactors and the guns, pale in the airlock and the helm
  for (const [x, y] of reactors.at) for (const [a, b] of [[4, 0], [-3.4, 2.6], [-3.4, -2.6], [0, upper(y) ? 3.6 : -3.6]]) lamp(max(0.6, x + a), y + b, '#ff7a45', 7, 0.8);
  lamp(11.4, 3, '#ffc79a', 7); lamp(11.4, 19, '#ffc79a', 7); lamp(21.5, 3, '#cfe6ff', 11); lamp(21.5, 18.2, '#ffd2a0', 11);
  for (const x of [20, 30, 52]) lamp(x, 11, '#ffd2a0', 10);
  for (const { stand: [x, y] } of guns) { lamp(x - 6, y, '#ffc79a', 9); lamp(x + 6, y, '#ffc79a', 9); }
  for (const [x, y] of [[59, 11], [65, 5], [65, 17], [71, 8], [71, 14]]) lamp(x, y, '#cfe6ff', 9);
}

/** What lies around: along the walls, low, and never like something to pick up. */
function clutter(t, layout) {
  const { PI } = Math, DEEP = layout.deck.deep, [upRow, lowLeft, lowRight, helmUp, helmLow] = layout.piles;
  // ---------- the engine room: two reactors, one for each large engine, and the cables between them
  for (const at of layout.reactors.at) t.reactor(at, layout.reactors.reach);
  for (const [y, s] of [[0.36, 1], [DEEP - 0.36, -1]]) { t.pipe(7.6, 13.8, y, 0.3, s > 0 ? 'cable' : 'bare', 0.16, 11); t.hose(s > 0 ? [[13.4, y + 0.5], [12.8, y + 1.8], [13.2, y + 3.6], [13.6, y + 5.4]] : [[13.4, y - 0.4], [12.9, y - 1], [13.1, y - 1.7], [13.3, y - 2.3]], 0.11, 'hose'); t.hose([[7.7, y + s * 4.6], [9.2, y + s * 4], [9.6, y + s * 2.4], [9.2, y + s * 0.4]], 0.15, 'hose'); }
  t.loom([[4.2, 7.7], [4.9, 8.6], [4.8, 13.4], [4.2, 14.3]], ['rubber', 'gun', 'rubber'], 0.06); t.loom([[1.4, 9.4], [1.6, 8.6], [2.2, 7.8]], ['rubber', 'gun'], 0.06);
  t.grate(8.6, 7.9, 0.5, 6.2); t.grate(10, 5.2, 3.4, 0.5); t.grate(10, 16.3, 3.4, 0.5); t.hatch(11.8, 3.6, 1.4, 1.4);
  t.toolbox(13.4, 6.4, PI / 2 + 0.05); t.wrench(9.4, 15.2, 2.4); t.bucket(0.5, 13.4); t.coil(9.2, 20.7, 0.45, 'rope'); t.sack(12.2, 20.6, 0.9, 0.7, 0.3); t.mug(1.3, 9.1); t.stool(9.2, 1.4);
  // ---------- the airlock: nothing that would be in the way, only hooks and a coil
  t.coil(15.9, 5.5, 0.45, 'rubber'); t.sack(27.2, 5.7, 0.9, 0.7, 0.15); t.patch(20, 3.4, 1.5, 1.2, 0.04); t.hatch(24.6, 3, 1.4, 1.4);
  // ---------- around the bench: spare barrels, papers, and parts
  for (let i = 0; i < 3; i++) t.bottle(15.6 + i * 0.36, 17.4 + (i % 2) * 0.12, 3.0, 0.13, PI / 2, i === 1 ? 'gun' : 'bare', 'pit');
  t.sheet(18.6, 20.2, 0.5, 0.65, 0.3); t.sheet(25.2, 20.0, 0.5, 0.65, -0.4); t.mug(27, 20.4, 'red'); t.wrench(17.2, 19.9, 0.4); t.wrench(26.2, 19.5, 1.1, 0.5); t.toolbox(27.9, 21.6, 0.04); t.stool(24, 19.6); t.hose([[26.5, 21.4], [27.4, 20.6], [28.6, 20.9], [29.9, 21.4]], 0.08, 'rubber'); t.bucket(15.6, 21.4);
  // ---------- the guns: boxes, shells, and a bed next to them
  t.bunk([upRow[0], upRow[1], 3, upRow[3]], 'blanket'); t.stack([upRow[0] + 3.1, upRow[1], upRow[2] - 3.1, upRow[3]], { second: 0.8 }); t.shells(lowRight); t.stack(lowLeft, { second: 0.8 });
  for (const { stand: [gx, sy] } of layout.guns) {
    const s = sy < DEEP / 2 ? 1 : -1, Y = (y) => (s > 0 ? y : DEEP - y);
    t.casings(gx + 2.3, Y(1.6), 1.5, 0.75, 34); t.casings(gx - 2.4, Y(1.4), 0.9, 0.5, 14); t.casings(gx + 0.2, Y(5), 2.6, 0.5, 9);
    t.hose([[gx - 1.2, Y(0.3)], [gx - 1.9, Y(0.95)], [gx - 3, Y(0.98)], [gx - 6.4, Y(0.95)], [gx - 7.1, Y(0.5)]], 0.09, 'rubber'); t.hose([[gx + 1.2, Y(0.3)], [gx + 1.8, Y(1.4)], [gx + 3, Y(1.45)], [gx + 4.6, Y(1.42)], [gx + 5, Y(0.9)]], 0.07, 'gun');
  }
  t.grate(33, 8.2, 3.4, 0.45); t.grate(33, 13.4, 3.4, 0.45); t.grate(50.5, 8.2, 3.4, 0.45); t.grate(50.5, 13.4, 3.4, 0.45); t.hatch(30.4, 11, 1.6, 1.6); t.patch(47, 7, 1.7, 1.2, 0.05); t.patch(34.6, 5.2, 1.5, 1.2, -0.05); t.patch(49, 17.2, 1.6, 1.3, 0.04);
  t.coil(53.6, 20.9, 0.5, 'rubber'); t.drum(54.9, 21.2, 0.42, 0.2, 'red'); t.sack(29.9, 6.4, 0.95, 0.7, 1.4); t.sheet(33.4, 1.8, 0.42, 0.56, -0.3); t.mug(31.4, 1.6); t.wrench(46.6, 20.2, 0.6); t.toolbox(55.2, 6.2, PI / 2);
  // ---------- the helm: the bridge of a ship that once had more people
  t.cabinets(helmUp, 3); t.cabinets(helmLow, 3);
  for (const [x, y, w, d] of layout.consoles) { const f = t.looking(x + 1.62, y + d / 2, -PI / 2); t.console_(f, d, 1.32, 0.5, [-1, 1]); for (const s of [-1, 1]) t.box(f, s * (d / 2 - 0.05), 0.42, 0.1, w - 0.1, 0, 0.3, 'red', 0.02); }
  for (const s of [-1, 1]) {
    const Y = (y) => (s < 0 ? y : DEEP - y);
    for (const [x0, x1] of [[58.6, 63.1], [63.2, 67.8]]) t.console_(t.looking((x0 + x1) / 2, Y(0.44), s < 0 ? 0 : PI), x1 - x0, 0.86, 0.46);
    const at = (u, off) => [68 + 8 * u - off * 0.7071, Y(8 * u + off * 0.7071)];
    for (const [u0, u1] of [[0.06, 0.49], [0.5, 0.93]]) t.console_(t.looking(...at((u0 + u1) / 2, 0.46), s < 0 ? -PI / 4 : PI + PI / 4), (u1 - u0) * 11.31, 0.9, 0.48);
  }
  t.console_(t.looking(75.52, 11, -PI / 2), 5.4, 0.94, 0.52);
  t.loom([[62.8, 4.8], [64, 5.2], [65.6, 4.4], [66.6, 1.2]], ['rubber', 'gun', 'rubber'], 0.05); t.loom([[62.8, 17.6], [64, 17.2], [65.6, 18], [66.6, 20.8]], ['rubber', 'gun', 'rubber'], 0.05);
  t.grate(62.4, 7.8, 3, 0.5); t.patch(65.2, 7, 1.4, 1.1, 0.06); t.mug(63.4, 1.2, 'red'); t.sheet(66.4, 19.6, 0.45, 0.6, 0.5); t.sheet(59.6, 1.6, 0.45, 0.6, -0.4); t.toolbox(59.3, 21.2, 0.1, 'hull');
}
