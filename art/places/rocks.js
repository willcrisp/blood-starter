// The quiet rocks, around a free middle for the core and a free spot for the sleeping maw. Of the same stone as npcs/source/pieces.js, whose kit.js this needs beside it.
// params: out, scale (pixels for a unit), samples
import { start, stage, ball, done, reseed, between, rnd, block, disk, rect, world, tube, clouds, noise3, PI, cos, sin, abs, hypot } from './kit.js';
const { out, scale = 16, samples = 40 } = params, HALF = [54, 40], U = 1 / 5.5; // units of the game to those of the kit, so that the grain of the stone is as large as on the maw
await start({ width: 64, height: 64, samples });
const stone = (n, r, [a, b, c]) => (d) => {
  const [x, y, z] = [d[0] * 1.3 + n * 9, d[1] * 1.3 + n * 4, d[2] * 1.3];
  let h = 1 + 0.32 * clouds(x, y, z, 6) + 0.1 * abs(noise3(x * 2.3, y * 2.3, z * 2.3)) + 0.02 * clouds(x * 9, y * 9, z * 9, 3);
  for (let i = 0; i < 16; i++) { const t = i * 2.4 + n, zz = 1 - (2 * (i + 0.5)) / 16, q = Math.sqrt(1 - zz * zz), k = 0.12 + 0.22 * abs(sin(i * 7.7 + n)), e = hypot(d[0] - q * cos(t), d[1] - q * sin(t), d[2] - zz) / k; if (e < 1.35) h += k * (e < 1 ? -0.5 * (1 - e ** 3) + 0.13 : 0.13 * (1 - (e - 1) / 0.35)); }
  return (r * h) / hypot(d[0] / a, d[1] / b, d[2] / c);
};
const put = (x, y, z = 0, turn = 0, name = 'rock') => { const ob = done(name); ob.location = [x * U, -y * U, z * U]; ob.rotation_euler = [0, 0, -turn]; };
/** x, y, half its size, its shape, its number and how it is turned */
const ROCKS = [[-31, -12, 12.5, [1.35, 1, 0.9], 1, 0.5], [15, -23, 9, [1.2, 1, 0.9], 2, -0.3], [-16, 22, 8.5, [1.25, 1, 0.9], 5, 2.2], [42, -14, 5.5, [1, 1.15, 0.9], 6, 0.4], [-40, 14, 5, [1.3, 0.9, 0.8], 7, 1], [-6, -27, 5, [1.3, 0.9, 0.8], 3, 0.8], [2, 31, 4, [1.3, 1, 0.9], 8, 0.2], [-36, 30, 3.2, [1, 1.2, 1], 9, 0], [32, -30, 3.2, [1.3, 1, 0.9], 10, 2], [-11, -11, 2.4, [1.2, 1, 1], 11, 0], [27, -9, 2, [1.3, 1, 1], 12, 1], [-10, 7, 1.7, [1.2, 1, 1], 14, 0]];
const SLEEPER = [28, 15, 24, 17]; // its middle, and half of what stays free
for (const [x, y, r, shape, n, turn] of ROCKS) { reseed(n); ball(r > 6 ? 260 : 160, r > 6 ? 150 : 90, stone(n, r * U, shape), 'rock'); put(x, y, 0, turn); }
reseed(5);
for (let i = 0, made = 0; made < 60 && i < 900; i++) {
  const [x, y, r] = ROCKS[Math.floor(rnd() * ROCKS.length)], a = between(0, 2 * PI), d = r * between(1.45, 2.3) + 0.5, px = x + d * cos(a), py = y + d * sin(a), s = between(0.3, 1.1);
  if (hypot(px, py) < 8 || abs(px) > 51 || abs(py) > 37 || hypot((px - SLEEPER[0]) / SLEEPER[2], (py - SLEEPER[1]) / SLEEPER[3]) < 1 || ROCKS.some(([u, v, q]) => hypot(px - u, py - v) < q * 1.35 + s)) continue;
  ball(36, 22, stone(i + 20, s * U, [between(1, 1.5), 1, 0.9]), 'rock'); put(px, py, 0, a, 'pebble'); made++;
}
const eye = stage({ samples, flat: true }); C.scene.render.film_transparent = true;
eye.data.type = 'ORTHO'; eye.data.ortho_scale = HALF[0] * 2 * U; eye.location = [0, 0, 80]; eye.rotation_euler = [0, 0, 0];
const r = await ba.render.frame({ path: `${out}/rocks-body.png`, width: HALF[0] * 2 * scale, height: HALF[1] * 2 * scale, samples, engine: 'CYCLES', device: 'CPU', attach: 'none' });
return r.elapsed_ms;
