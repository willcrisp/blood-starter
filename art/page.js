// The pictures around the game: the ship behind the lobby, the crew that waits in it, both endings, the name of the game, and the
// icon of the tab. scripts/page-art.sh runs it, on a computer without a graphics card too. `ship` is the model of the Ember with its roof on (that of the Cinder works too), and `mech` the one that mech/mech.js saves.
const { out, ship, mech, what, samples = 48, scale = 1, font, colors = [] } = params;
const linear = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const { PI, hypot, acos, atan2, cos, sin, round } = Math;
const material = (name) => D.materials.get(name), skin = (name) => material(name).node_tree.nodes.get('Principled BSDF').inputs;

function aim(ob, from, to) {
  const d = to.map((v, i) => v - from[i]), far = hypot(...d);
  ob.location = from;
  ob.rotation_euler = [acos(-d[2] / far), 0, atan2(d[0], -d[1]) + PI];
}
function sun(from, hex, energy, angle = 0.1) {
  const lamp = Object.assign(D.lights.new('sun', 'SUN'), { energy, angle, color: linear(hex) }), ob = D.objects.new('sun', lamp);
  C.scene.collection.objects.link(ob);
  aim(ob, from, [0, 0, 0]);
}
/** The same light for all of them: a warm sun from the upper left, and a weak cool one from the other side. */
function stage(strong = 1, soft = 0.1) {
  for (const ob of Array.from(D.objects)) if (ob.type === 'LIGHT' || ob.name === 'floor') D.objects.remove(ob);
  const { scene } = C, air = scene.world.node_tree.nodes.get('Background').inputs;
  air.get('Color').default_value = [0.55, 0.62, 0.8, 1];
  air.get('Strength').default_value = soft;
  scene.view_settings.view_transform = 'AgX';
  try { scene.view_settings.look = 'AgX - Medium High Contrast'; } catch {}
  scene.view_settings.exposure = 0.35;
  Object.assign(scene.cycles, { use_denoising: true, max_bounces: 4 });
  scene.render.film_transparent = true;
  scene.render.image_settings.color_mode = 'RGBA';
  return strong;
}
const eye = () => D.objects.get('eye');
const shoot = (name, width, height) => ba.render.frame({ path: `${out}/${name}.png`, width: round(width * scale), height: round(height * scale), samples, engine: 'CYCLES', device: 'CPU', film_transparent: true, attach: 'none' });

if (what === 'ship' || what === 'through' || what === 'lost') {
  await ba.session.open({ path: ship });
  stage();
  const whole = D.objects.get('cinder'), { vertices, polygons } = whole.data, co = new Float32Array(vertices.length * 3);
  vertices.foreach_get('co', co);
  let stern = Infinity, bow = -Infinity;
  for (let i = 0; i < co.length; i += 3) { stern = Math.min(stern, co[i]); bow = Math.max(bow, co[i]); }
  /** A place around the ship: lengths of the ship from its middle, forward, to the left and up. */
  const long = bow - stern, around = ([x, y, z]) => [(stern + bow) / 2 + x * long, y * long, z * long];
  // The Ember is short and broad. It needs more room at the sides, and its halves are nearer to each other.
  const isShort = long < 200, room = isShort ? 0.78 : 1, part = isShort ? 0.55 : 1;
  const look = (from, to, lens) => { Object.assign(eye().data, { type: 'PERSP', lens, clip_end: 2000 }); aim(eye(), around(from), around(to)); };
  if (what === 'ship') {
    sun([-6, -9, 11], '#fff0de', 3.6, 0.06); sun([-12, 14, 3], '#8fb4ff', 1); sun([14, -6, 3], '#ffd2b0', 1.2, 0.2);
    look([-0.72, -0.5, 0.26], [-0.17, 0, 0], 36);
    await shoot('ship', 2400, 1350);
  } else if (what === 'through') {
    // Off to where the light is, with its engines burning
    sun([16, 9, 10], '#ffd9a0', 3.6, 0.1); sun([-6, -9, 13], '#fff0de', 1.5); sun([-12, -6, 5], '#8fb4ff', 1.2);
    skin('drive').get('Emission Color').default_value = [...linear('#ffc890'), 1];
    skin('drive').get('Emission Strength').default_value = 9;
    look([-0.85, -0.26, 0.17], [isShort ? -0.23 : -0.17, isShort ? 0.03 : 0, 0], 40 * room);
    await shoot('through', 1920, 1080);
  } else {
    // No light on, broken in two, with embers where it broke, and the light of the star that blew up on it
    for (const name of ['window', 'white', 'drive', 'core', 'signal']) { skin(name).get('Emission Strength').default_value = 0; skin(name).get('Base Color').default_value = [0.01, 0.012, 0.015, 1]; }
    sun([-9, 16, 6], '#d9a8ff', 9, 0.05); sun([4, -8, 10], '#a070ff', 1.1);
    const ember = D.materials.new('ember'); ember.use_nodes = true;
    const burns = ember.node_tree.nodes.get('Principled BSDF').inputs; burns.get('Base Color').default_value = [0.02, 0.01, 0.01, 1]; burns.get('Emission Color').default_value = [...linear('#ff4a26'), 1]; burns.get('Emission Strength').default_value = 2.5;
    const faces = Array.from(polygons, (p) => ({ v: Array.from(p.vertices), m: p.material_index })), mats = [...Array.from(whole.data.materials), ember];
    // Where it broke isn't straight
    const from = ({ v }) => { let x = 0, y = 0, z = 0; for (const i of v) { x += co[i * 3] / v.length; y += co[i * 3 + 1] / v.length; z += co[i * 3 + 2] / v.length; } return x - (stern + long * 0.52 + 2.6 * sin(y * 0.8) + 1.8 * sin(z * 1.4 + y)); };
    const isFore = (f) => from(f) > 0;
    for (const f of faces) if (Math.abs(from(f)) < 0.7) f.m = mats.length - 1;
    const half = (name, some) => {
      const ids = new Map(), points = [], list = some.map(({ v }) => v.map((i) => { if (!ids.has(i)) { ids.set(i, points.length); points.push([co[i * 3], co[i * 3 + 1], co[i * 3 + 2]]); } return ids.get(i); }));
      const mesh = D.meshes.new(name); mesh.from_pydata(points, [], list); for (const m of mats) mesh.materials.append(m); mesh.polygons.foreach_set('material_index', some.map(({ m }) => m)); mesh.update();
      const ob = D.objects.new(name, mesh); C.scene.collection.objects.link(ob); return ob;
    };
    const fore = half('fore', faces.filter(isFore)), aft = half('aft', faces.filter((f) => !isFore(f)));
    D.objects.remove(whole);
    fore.location = [13 * part, -3 * part, -4 * part]; fore.rotation_euler = [0.22, 0.06, -0.05];
    aft.location = [-4 * part, 0.5, 0.5]; aft.rotation_euler = [-0.18, -0.06, 0.08];
    look([0.95, -0.62, 0.34], [0.12, 0, -0.06], 38 * room);
    await shoot('lost', 1920, 1080);
  }
}

if (what === 'crew') {
  await ba.session.open({ path: mech });
  stage(1, 0.25);
  sun([4, -7, 9], '#fff0de', 3.6); sun([-6, 5, 5], '#8fb4ff', 3); sun([9, 5, 2], '#ffd2b0', 0.6, 0.3);
  Object.assign(eye().data, { type: 'PERSP', lens: 85 });
  aim(eye(), [8.6, -3.6, 3.4], [0.05, 0, 1.1]);
  for (const [i, hex] of colors.entries()) {
    for (const name of ['paint', 'paintedge']) for (const node of Array.from(material(name).node_tree.nodes)) if (node.bl_idname === 'ShaderNodeMix') node.inputs[6].default_value = [...linear(hex), 1];
    await shoot(`crew-${i}`, 360, 400);
  }
}

if (what === 'title' || what === 'icon') {
  // Letters cut from the plates of the ship: steel below, and on it the paint that is left
  await ba.session.open({ path: ship });
  stage(1, 0.35);
  D.objects.remove(D.objects.get('cinder'));
  const TALL = 6, SLANT = 0.2, text = what === 'icon' ? 'W' : 'WFTL';
  const layer = (name, thick, z, offset, face, side) => {
    const curve = D.curves.new(name, 'FONT');
    Object.assign(curve, { body: text, font: D.fonts.load(font), size: 7.2, resolution_u: 6, extrude: thick / 2, offset, bevel_depth: 0.07, bevel_resolution: 0, space_character: 1.1 });
    const flat = D.objects.new(name, curve); C.scene.collection.objects.link(flat); C.view_layer.update();
    const mesh = D.meshes.new_from_object(flat.evaluated_get(C.evaluated_depsgraph_get())); D.objects.remove(flat);
    const co = new Float32Array(mesh.vertices.length * 3); mesh.vertices.foreach_get('co', co);
    for (let i = 0; i < co.length; i += 3) { co[i] += SLANT * co[i + 1]; co[i + 2] += z + thick / 2; }
    mesh.vertices.foreach_set('co', co); mesh.materials.clear();
    for (const m of [face, 'edge', side]) mesh.materials.append(material(m));
    mesh.polygons.foreach_set('material_index', Array.from(mesh.polygons, (p) => (p.normal[2] > 0.95 ? 0 : p.normal[2] > 0.2 ? 1 : 2))); mesh.update();
    C.scene.collection.objects.link(D.objects.new(name, mesh));
    return co;
  };
  layer('steel', 0.9, 0, 0.1, 'dark', 'dark');
  const co = layer('paint', 0.3, 1.0, -0.07, 'bone', 'hull');
  let low = [1e9, 1e9], high = [-1e9, -1e9]; for (let i = 0; i < co.length; i++) if (i % 3 < 2) { low[i % 3] = Math.min(low[i % 3], co[i]); high[i % 3] = Math.max(high[i % 3], co[i]); }
  const mid = [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, 0.6], wide = high[0] - low[0];
  sun([-7, 9, 8], '#fff0de', 3.4, 0.05); sun([9, -6, 6], '#8fb4ff', 1.2);
  if (what === 'icon') {
    Object.assign(eye().data, { type: 'ORTHO', ortho_scale: wide * 1.42 });
    aim(eye(), [mid[0], mid[1] - 0.01, 40], mid);
    await shoot('icon', 256, 256);
  } else {
    Object.assign(eye().data, { type: 'PERSP', lens: 70 });
    aim(eye(), [mid[0], mid[1] - wide * 0.62, wide * 2.35], mid);
    await shoot('title', 1800, 900);
  }
}
return 'done';
