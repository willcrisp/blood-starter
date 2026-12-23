// The lettering on the page and the icon of the tab: WFTL in bone, going so fast that the blood stays behind.
// The blood is simulated (Baku's fluid solver) and really hits and runs around the letters. scripts/title.sh runs this.
import { color, linear } from './iso.js';

const { root, scratch, samples = 96, only = '' } = params;
const TALL = 0.5, THICK = 0.05, SLANT = 0.2;

/** `text` in Anton as one mesh, upright in x and z. Also says how wide it is. */
function letters(text) {
  const curve = D.curves.new('text', 'FONT');
  Object.assign(curve, { body: text, font: D.fonts.load(`${root}/web/anton.woff2`), size: 1, resolution_u: 6, extrude: 0.1, space_character: 1.04 });
  const flat = D.objects.new('text', curve);
  C.scene.collection.objects.link(flat);
  C.view_layer.update();
  const mesh = D.meshes.new_from_object(flat.evaluated_get(C.evaluated_depsgraph_get()));
  D.objects.remove(flat);
  const co = new Float32Array(mesh.vertices.length * 3);
  mesh.vertices.foreach_get('co', co);
  const low = [Infinity, Infinity], high = [-Infinity, -Infinity];
  for (let i = 0; i < co.length; i++) if (i % 3 < 2) { low[i % 3] = Math.min(low[i % 3], co[i]); high[i % 3] = Math.max(high[i % 3], co[i]); }
  const size = TALL / (high[1] - low[1]);
  for (let i = 0; i < co.length; i += 3) {
    const [x, y, z] = [co[i], co[i + 1], co[i + 2]];
    co[i + 2] = (y - low[1]) * size;
    co[i + 1] = (-z / 0.1) * THICK;
    co[i] = (x - low[0]) * size + SLANT * co[i + 2];
  }
  mesh.vertices.foreach_set('co', co);
  mesh.update();
  const ob = D.objects.new('letters', mesh);
  C.scene.collection.objects.link(ob);
  return { ob, wide: (high[0] - low[0]) * size + SLANT * TALL };
}

/** Corners and triangles of a mesh, as the solver wants them. */
function shape_of(mesh) {
  mesh.calc_loop_triangles();
  return { vertices: Array.from(mesh.vertices, (v) => v.co.toArray()), triangles: Array.from(mesh.loop_triangles, (t) => Array.from(t.vertices)) };
}

/** Where the first letter begins at the height `z`. */
const back_at = ({ vertices, triangles }, z) => Math.min(...triangles.flatMap((t) => t.flatMap((_, i) => {
  const [a, b] = [vertices[t[i]], vertices[t[(i + 1) % 3]]];
  return (a[2] - z) * (b[2] - z) < 0 ? [a[0] + ((b[0] - a[0]) * (z - a[2])) / (b[2] - a[2])] : [];
})));

const FPS = 900, FRAMES = 109, STRIDE = 12, LAST = 109;

async function simulate(dir) {
  await ba.session.reset({ width: 640, height: 360, fps: 60 });
  const { ob, wide } = letters('WFTL');
  const solid = shape_of(ob.data);
  let seed = 7;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // the same every time

  // The solver takes six sources at most, and none may touch another. So a source is many small discs with one speed.
  const sources = [[4.1, 0.12], [5.6, -0.1], [7.1, 0.05], [8.2, -0.04], [9.2, 0.03], [10, -0.02]]
    .map(([speed, lift]) => ({ speed, lift, vertices: [], triangles: [] }));
  const disc = ({ vertices, triangles }, x, y, z, r) => {
    const n = vertices.length;
    vertices.push([x, y, z]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * Math.PI;
      vertices.push([x, y + r * Math.cos(a), z + r * Math.sin(a)]);
      triangles.push([n, n + 1 + i, n + 1 + ((i + 1) % 8)]);
    }
  };
  // Where the streaks begin, and how many: right behind the W, and at the far side of W, F and T.
  [[0, 20], [0.42, 8], [0.66, 6], [0.9, 6]].forEach(([at, count], place) => {
    for (let i = 0; i < count; i++) {
      const z = TALL * (0.03 + (0.94 * (i + 0.15 + 0.7 * chance())) / count);
      const source = sources[(i * 5 + place + Math.floor(chance() * 2)) % 6];
      if (place) disc(source, at + 0.1 * chance() + SLANT * z, THICK + 0.04 + 0.05 * chance(), z, 0.009 + 0.012 * chance() ** 2);
      else disc(source, back_at(solid, z) - 0.02, (chance() - 0.45) * 0.07, z, 0.009 + 0.024 * chance() ** 2.2);
    }
  });

  const cell = 0.0085, min = [-1.25, -0.12, -0.14], max = [wide + 0.04, 0.2, TALL + 0.14];
  const resolution = min.map((a, i) => Math.ceil((max[i] - a) / cell / 8) * 8);
  await ba.fluid.solve({
    preset: 'blood', viscosity: 0.01, surface_tension: 0.35, gravity: [0, 0, 0], fps: FPS, frames: FRAMES, stride: STRIDE,
    resolution, domain_min: min, domain_max: min.map((a, i) => a + resolution[i] * cell),
    emitters: sources.map(({ speed, lift, vertices, triangles }, i) => ({
      id: `streaks${i}`, shape: { MeshSurface: { vertices, triangles } }, initial_velocity: [-speed, 0, lift * speed], continuous: true, start_frame: 0, end_frame: FRAMES, particles_per_cell: 8, jitter: 1,
    })),
    colliders: [{ id: 'letters', shape: { TriangleMesh: solid } }],
    foam: false, whitewater: false, receivers: [], layers: ['liquid'], sequence_dir: dir, playback: 'none',
    // Small enough for a graphics card that is only simulated, where no buffer may be over 128 MB.
    max_particles: 600000, meshing: { surface_scale: 1, max_vertices: 900000, max_triangles: 1800000 },
  });
}

const paint = (name, hex, settings) => {
  const material = D.materials.new(name);
  material.use_nodes = true;
  const { inputs } = material.node_tree.nodes.get('Principled BSDF');
  inputs.get('Base Color').default_value = [...linear(hex), 1];
  for (const [key, value] of Object.entries(settings)) inputs.get(key).default_value = value;
  return material;
};

const wear = (ob, material) => { ob.data.materials.clear(); ob.data.materials.append(material); };

const look_at = (ob, from, to) => {
  ob.location = from;
  ob.rotation_euler = Vector(to.map((t, i) => t - from[i])).to_track_quat('-Z', 'Y').to_euler();
};

function light(name, from, to, size, size_y, energy, tint) {
  const lamp = Object.assign(D.lights.new(name, 'AREA'), { shape: 'RECTANGLE', size, size_y, energy, color: tint });
  const ob = D.objects.new(name, lamp);
  C.scene.collection.objects.link(ob);
  look_at(ob, from, to);
}

async function picture({ text, path, width, height, icon }) {
  await ba.session.reset({ width, height, fps: 60 });
  for (const ob of Array.from(D.objects)) D.objects.remove(ob);
  const scene = C.scene;
  const { ob } = letters(text);
  wear(ob, paint('bone', color.bone, { Roughness: 0.75 }));
  Object.assign(ob.modifiers.new('edge', 'BEVEL'), { width: 0.004, segments: 2, limit_method: 'ANGLE' });

  await ba.fluid.load_sequence_frame({ sequence_dir: scratch, layer: 'liquid', frame: LAST, object: 'blood', auto_material: false });
  const blood = D.objects.get('blood');
  wear(blood, paint('blood', '#d0102c', { Roughness: 0.12, 'Coat Weight': 1, 'Coat Roughness': 0.03, 'Subsurface Weight': 0.25, 'Subsurface Scale': 0.02, 'Subsurface Radius': [1, 0.12, 0.1] }));
  Object.assign(blood.modifiers.new('smooth', 'SMOOTH'), { factor: 0.5, iterations: 3 });
  blood.data.shade_smooth();
  blood.location = [0.018, 0, 0]; // closes the gap where the streaks begin

  light('top', [0.3, -0.9, 1.9], [0.3, 0, 0.25], 2.4, 0.5, 42, [1, 0.97, 0.94]);
  light('left', [-1.8, -1.1, 0.5], [0, 0, 0.25], 0.3, 1.5, 14, [1, 0.75, 0.7]);
  light('behind', [1.4, 1.2, 0.1], [0.4, 0, 0.25], 2, 0.3, 26, [1, 0.45, 0.4]);
  scene.world = D.worlds.new('air');
  scene.world.use_nodes = true;
  const air = scene.world.node_tree.nodes.get('Background').inputs;
  air.get('Color').default_value = [1, 0.8, 0.8, 1];
  air.get('Strength').default_value = 0.25;

  const lens = D.cameras.new('eye'), eye = D.objects.new('eye', lens);
  scene.collection.objects.link(eye);
  scene.camera = eye;
  if (icon) {
    const side = 0.64, x = 0.18, z = 0.25;
    Object.assign(lens, { type: 'ORTHO', ortho_scale: side });
    look_at(eye, [x, -4, z], [x, 0, z]);
    // A black sheet with round corners behind it, because a tab can be white. What sticks out over it is cut off.
    const round = Array.from({ length: 64 }, (_, i) => {
      const a = ((i + 0.5) / 64) * 2 * Math.PI, r = side * 0.2, m = side / 2 - r;
      return [x + Math.sign(Math.cos(a)) * m + r * Math.cos(a), 0.5, z + Math.sign(Math.sin(a)) * m + r * Math.sin(a)];
    });
    const sheet = D.meshes.new('sheet');
    sheet.from_pydata(round, [], [round.map((_, i) => i)]);
    scene.collection.objects.link(D.objects.new('sheet', sheet));
    wear(D.objects.get('sheet'), paint('sheet', '#090909', { Roughness: 1, 'Specular IOR Level': 0 }));
  } else {
    lens.lens = 70;
    look_at(eye, [0.62, -4.6, 0], [0.06, 0, 0.25]);
  }

  Object.assign(scene.render, { engine: 'CYCLES', film_transparent: true });
  Object.assign(scene.cycles, { device: 'CPU', samples, use_denoising: true, max_bounces: 5 });
  scene.view_settings.view_transform = 'Standard';
  scene.render.image_settings.color_mode = 'RGBA';
  await ba.render.frame({ path, device: 'CPU', attach: 'none' });
}

if (only !== 'pictures') await simulate(scratch);
if (only !== 'simulation') {
  await picture({ text: 'W', path: `${root}/web/icon.png`, width: 256, height: 256, icon: true });
  await picture({ text: 'WFTL', path: `${scratch}/title.png`, width: 1600, height: 460 });
  // As WebP it is much smaller. The scene still has the view transform of the last picture, which keeps the colors.
  const { image_settings } = C.scene.render;
  Object.assign(image_settings, { file_format: 'WEBP', color_mode: 'RGBA', quality: 88 });
  await ba.image.save({ image: D.images.load(`${scratch}/title.png`).name, path: `${root}/web/title.webp` });
}
return 'done';
