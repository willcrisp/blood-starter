// The camera, the light and the paper that every piece shares. Runs inside Baku, not in the page.
//
// One meter on the ground is one tile, and a tile is a diamond of 128 by 64 pixels. This is where that is decided.
export const TILE = 128;
const PX = TILE / Math.SQRT2; // pixels for a meter that is seen straight on
const R = Math.SQRT1_2;
const TILT = Math.PI / 6; // the camera looks down by 30 degrees, which makes a diamond half as high as it is wide

// Where right, up and towards the camera are in the world
const right = [R, R, 0];
const up = [-R * Math.sin(TILT), R * Math.sin(TILT), Math.cos(TILT)];
const back = [R * Math.cos(TILT), -R * Math.cos(TILT), Math.sin(TILT)];

// The light comes from above, and from the left of the picture. Tilted around x first, and then around y.
const LAMP = [0.35, -0.6];
const rays = [-Math.sin(LAMP[1]) * Math.cos(LAMP[0]), Math.sin(LAMP[0]), -Math.cos(LAMP[0]) * Math.cos(LAMP[1])];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// The colors of docs/look.md
export const color = {
  black: '#1b1618', wine: '#7d0f3c', rose: '#d92b5c', scarlet: '#dc1f3a', ember: '#d9431f', bone: '#eadccb',
};

export const linear = (hex) => [1, 3, 5].map((i) => {
  const v = parseInt(hex.slice(i, i + 2), 16) / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
});

/** Matte paper of one color, with a little grain. */
export function paper(hex) {
  const known = D.materials.get(hex);
  if (known) return known;
  const mat = D.materials.new(hex);
  mat.use_nodes = true;
  const { nodes, links } = mat.node_tree;
  const skin = nodes.get('Principled BSDF');
  skin.inputs.get('Base Color').default_value = [...linear(hex), 1];
  skin.inputs.get('Roughness').default_value = 1;
  skin.inputs.get('Specular IOR Level').default_value = 0;
  const grain = nodes.new('ShaderNodeTexNoise');
  grain.inputs.get('Scale').default_value = 60;
  const bump = nodes.new('ShaderNodeBump');
  bump.inputs.get('Strength').default_value = 0.12;
  bump.inputs.get('Distance').default_value = 0.01;
  links.new(grain.outputs.get('Fac'), bump.inputs.get('Height'));
  links.new(bump.outputs.get('Normal'), skin.inputs.get('Normal'));
  return mat;
}

/** A sheet cut along `points` ([x, y] in meters, counterclockwise), `thick` meters high, with its underside at `z`. */
export function cut(name, points, { z = 0, thick = 0.04, hex = color.black } = {}) {
  const n = points.length;
  const verts = [...points.map(([x, y]) => [x, y, z]), ...points.map(([x, y]) => [x, y, z + thick])];
  const ring = [...Array(n).keys()];
  const faces = [ring.toReversed(), ring.map((i) => i + n), ...ring.map((i) => [i, (i + 1) % n, ((i + 1) % n) + n, i + n])];
  const mesh = D.meshes.new(name);
  mesh.from_pydata(verts, [], faces);
  mesh.update();
  mesh.materials.append(paper(hex));
  const ob = D.objects.new(name, mesh);
  C.scene.collection.objects.link(ob);
  const soft = ob.modifiers.new('edge', 'BEVEL');
  soft.width = Math.min(0.008, thick / 4);
  soft.segments = 2;
  return ob;
}

/** Points for `cut`: around the middle, with radius `radius(i)` at each of the `n`. */
export const around = (n, radius, turn = 0) =>
  [...Array(n).keys()].map((i) => {
    const a = turn + (i / n) * 2 * Math.PI;
    return [radius(i) * Math.cos(a), radius(i) * Math.sin(a)];
  });

/** An empty scene with the light in it. The light stays where it is when a piece turns. */
export async function studio({ samples }) {
  await ba.session.reset({ width: 64, height: 64, fps: 24 });
  for (const ob of Array.from(D.objects)) D.objects.remove(ob);
  const scene = C.scene;
  scene.render.engine = 'CYCLES';
  scene.cycles.device = 'CPU';
  scene.cycles.samples = samples;
  scene.cycles.use_denoising = true;
  scene.cycles.seed = 1;
  scene.render.film_transparent = true;
  scene.render.image_settings.file_format = 'PNG';
  scene.render.image_settings.color_mode = 'RGBA';
  // Without this Blender films the colors, and the red of the page isn't the red of the piece.
  scene.view_settings.view_transform = 'Standard';

  const world = scene.world ?? (scene.world = D.worlds.new('air'));
  world.use_nodes = true;
  const air = world.node_tree.nodes.get('Background');
  air.inputs.get('Color').default_value = [1, 0.93, 0.93, 1];
  air.inputs.get('Strength').default_value = 0.45;

  const sun = D.lights.new('sun', 'SUN');
  sun.energy = 2.4;
  sun.angle = 0.2;
  const lamp = D.objects.new('sun', sun);
  lamp.rotation_euler = [...LAMP, 0];
  scene.collection.objects.link(lamp);

  const eye = D.objects.new('eye', D.cameras.new('eye'));
  eye.data.type = 'ORTHO';
  eye.rotation_euler = [Math.PI / 2 - TILT, 0, Math.PI / 4];
  scene.collection.objects.link(eye);
  scene.camera = eye;
}

/** Something that takes only the shadow, so that it ends up in the picture with nothing below it. */
export function ground() {
  const s = 20;
  const ob = cut('ground', [[-s, -s], [s, -s], [s, s], [-s, s]], { z: -0.02, thick: 0.02, hex: '#ffffff' });
  ob.is_shadow_catcher = true;
  return ob;
}

const BLUR = 0.35; // how much wider a shadow gets for each meter that it falls

/** The room that `parts` take in the picture, in pixels from the piece's own middle on the ground: left, right, up and down. */
export function extent(parts, shadow) {
  C.view_layer.update();
  const box = [0, 0, 0, 0];
  const add = (p, more = 0) => {
    const x = dot(p, right) * PX;
    const y = dot(p, up) * PX;
    box[0] = Math.max(box[0], more - x);
    box[1] = Math.max(box[1], more + x);
    box[2] = Math.max(box[2], more + y);
    box[3] = Math.max(box[3], more - y);
  };
  for (const ob of parts) {
    const m = ob.matrix_world;
    for (const v of Array.from(ob.data.vertices)) {
      const p = m.matmul(v.co).toArray();
      add(p);
      if (!shadow || p[2] <= 0) continue;
      const fall = -p[2] / rays[2]; // until it is on the ground
      add([p[0] + rays[0] * fall, p[1] + rays[1] * fall, 0], fall * BLUR * PX);
    }
  }
  return box;
}

/** Points the camera so that the picture is `width` by `height`, with the piece's middle on the ground at the pixel `ax`, `ay`. */
export function aim({ width, height, ax, ay }, scale) {
  const { render, camera } = C.scene;
  render.resolution_x = width * scale;
  render.resolution_y = height * scale;
  render.resolution_percentage = 100;
  camera.data.ortho_scale = Math.max(width, height) / PX;
  const x = (width / 2 - ax) / PX;
  const y = (ay - height / 2) / PX;
  camera.location = [0, 1, 2].map((i) => right[i] * x + up[i] * y + back[i] * 30);
}

/**
 * Lets the faint outer part of a shadow end in nothing. The air throws a shadow too, that goes on far past the picture, and would be cut
 * off in a line that shows on a light ground.
 */
export async function clear_edge(path) {
  const image = D.images.load(path);
  const [w, h] = Array.from(image.size);
  const px = new Float32Array(w * h * 4);
  image.pixels.foreach_get(px);
  const alpha = (x, y) => px[(y * w + x) * 4 + 3];
  let haze = 0;
  for (let x = 0; x < w; x++) haze = Math.max(haze, alpha(x, 0), alpha(x, h - 1));
  for (let y = 0; y < h; y++) haze = Math.max(haze, alpha(0, y), alpha(w - 1, y));
  if (haze > 0.15) throw new Error(`${path}: the piece or its shadow doesn't fit in the picture. See extent in iso.js`);
  if (haze > 0) {
    for (let i = 3; i < px.length; i += 4) px[i] = Math.max(0, (px[i] - haze) / (1 - haze));
    image.pixels.foreach_set(px);
    image.update();
    await ba.image.save({ image: image.name, path, raw: true, bit_depth: 8 });
  }
  D.images.remove(image);
}
