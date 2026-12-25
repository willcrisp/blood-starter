// Our guns at the sides, the cannon on top, and everything that flies: how they look, and where they point. What they do is in `live/guns.blood`, `live/cannon.blood` and `live/shells.blood`.
//
// Nobody's view is cut off at a gun. Whoever is at one sees a thin line to where its shots end, which gets warmer the hotter the gun is.

import { isStill, load, turn } from "./paint.js";
import { CANNON, GUNS, isInHull } from "./ship.js";
import { bolt, charged, echo, rail, shell } from "./sound.js";

const BARREL = 4;
/** The makes, in the order of `Make` in live/guns.blood. `reach` is how far each goes from the middle of the gun, for each step of the part that changes it. `charge` is in seconds, and `wide` in radians for
 * flames, and in units for the shot of a rail gun. All of them are from the tables there. */
export const MAKES = [
  { name: "Gatling", reach: [75, 75, 75, 75] },
  { name: "Rail gun", reach: [110, 110, 110, 110], charge: [3, 2.4, 1.9, 1.4], wide: [1.6, 3, 4.8, 7] },
  { name: "Lightning", reach: [60, 60, 60, 60] },
  { name: "Flames", reach: [24, 29, 35, 42], wide: [0.28, 0.4, 0.54, 0.72] },
];
export const GATLING = 0, RAIL = 1, LIGHTNING = 2, FLAMES = 3;
const reachOf = ({ make, steps }) => MAKES[make].reach[steps[1]], chargeOf = ({ steps }) => MAKES[RAIL].charge[steps[1]], wideOf = ({ make, steps }) => MAKES[make].wide?.[steps[2]] ?? 0;
/** The cannon, as in live/cannon.blood: how many shots it has, how far they go from its middle, how far around that they blow up what is small, and what `pick` says to load before they are gone. */
export const SHOTS = 3, CANNON_REACH = 99, BURST = 9, RELOAD = 1;
export const canReload = ({ shots }) => shots > 0 && shots < SHOTS;

/** The Gatling cannon, pointing right: `art/gun` makes it. The turret, the barrels, and how they glow, which has 8 pictures in a row that are a sixth of a turn together. */
const GUN = { wide: 672, deep: 304, scale: 80, pictures: ["base", "barrels", "hot"].map((part) => load(`gun-${part}.webp`)) };
/** The other makes, by their number, just as large. */
const OTHERS = [null, "rail", "lightning", "flame"].map((name) => name && load(`gun-${name}.webp`));
/** The turret of the cannon from outside, pointing right. */
const TURRET = { picture: load("gun-cannon.webp"), scale: 60 };
/** How far one hears a gun, and one that charges. */
export const HEARS = { gun: 60, charge: 30 };

/** Where one of their shells will hit our hull, `[x, y, seconds]`, or null if it flies past. */
export function landingOf({ x, y, vx, vy, left }) {
  for (let t = 0; t <= left; t += 0.02) if (isInHull(x + vx * t, y + vy * t)) return [x + vx * t, y + vy * t, t];
  return null;
}

/** The numbers of the guns, in the order of `put_guns` and `put_cannon` in Blood. `next()` gives the next one. */
export function readGuns(next) {
  const guns = GUNS.map(() => ({ aim: next(), heat: next(), isJammed: next() === 1, load: next(), make: next(), steps: [next(), next(), next()] }));
  const sparks = Array.from({ length: next() }, () => ({ age: next(), isRail: next() === 1, x: next(), y: next(), toX: next(), toY: next() }));
  return { guns, sparks, cannon: { aim: next(), shots: next(), load: next() } };
}
export const readShells = (next) => Array.from({ length: next() }, () => ({ id: next(), x: next(), y: next(), vx: next(), vy: next(), left: next(), ours: next() === 1, isBig: next() === 1 }));

export function armory(view, { halo, jag }, { play, from }) {
  const { c } = view;
  /** The thinnest line that one still sees, in units. */
  const thin = (wide) => Math.max(wide, 1.1 / view.scale);

  // ---- Where they point ----

  /** A line to where the shots of a gun end, from its middle, with a mark there. `warm` is how hot it is, and `full` how much it has charged or loaded, both up to 1. For who isn't at that gun, it `isFaint`. */
  function drawAim(aim, near, reach, warm, full, isFaint) {
    c.save();
    c.rotate(aim);
    const color = `rgb(255 ${Math.round(236 - 150 * warm)} ${Math.round(215 - 175 * warm)})`, line = c.createLinearGradient(near, 0, reach, 0);
    line.addColorStop(0, "#eadccb00");
    line.addColorStop(0.15, color);
    line.addColorStop(1, color);
    c.globalAlpha = isFaint ? 0.12 : 0.5 + 0.3 * warm;
    c.strokeStyle = line;
    c.lineCap = "butt";
    c.lineWidth = thin(0.14);
    c.beginPath();
    c.moveTo(near, 0);
    c.lineTo(reach, 0);
    c.stroke();
    if (!isFaint) {
      if (full > 0) {
        c.globalAlpha = 0.9;
        c.lineWidth = thin(0.35);
        c.beginPath();
        c.moveTo(near, 0);
        c.lineTo(near + (reach - near) * full, 0);
        c.stroke();
      }
      // The mark: two short lines across the end
      c.globalAlpha = 0.95;
      c.lineWidth = thin(0.3);
      c.strokeStyle = color;
      c.beginPath();
      for (const side of [-1, 1]) {
        c.moveTo(reach - 1.6, side * 1.7);
        c.lineTo(reach, side * 1.7);
        c.lineTo(reach, side * 0.7);
      }
      c.stroke();
    }
    c.restore();
  }

  // ---- The guns at the sides ----

  /** How each gun is shown: its make, where it points, how far its barrels are turned, in pictures, and how fast, how hot it was, when it last shot, and the smoke that rises from it. */
  const barrels = GUNS.map(() => ({ aim: null, turned: 0, spin: 0, heat: 0, load: 0, shotAt: 0, smoke: [], make: 0, isRoaring: false, charge: 0, isBurning: false, flames: [] }));

  /** One of them. The barrels of a Gatling turn while it shoots, and glow the hotter they are. When a gun is too hot, it smokes until it is cold. `isMine` is for who is at it. */
  function drawGun(gun, one, shown, gunner, isMine, seconds, now) {
    const { aim, heat, isJammed, load, make } = one, pulls = Boolean(gunner?.grab && !isJammed), wasLoad = shown.load;
    shown.aim = shown.aim === null ? aim : shown.aim + (aim - shown.aim) * (1 - Math.exp(-25 * seconds));
    const isTurning = pulls && !make;
    shown.spin += ((isTurning ? 170 : 0) - shown.spin) * (1 - Math.exp(-(isTurning ? 8 : 2) * seconds));
    // With more than 3 pictures at once, they would seem to turn the other way.
    shown.turned += Math.min(3, shown.spin * seconds);
    // Lightning loads again after each bolt, and the rail gun is hot after each shot.
    const isShot = shown.make === make && (make === RAIL ? heat > shown.heat + 0.5 : make === LIGHTNING ? load > wasLoad + 0.5 : heat > shown.heat);
    if (isShot) shown.shotAt = now;
    if (isShot && make === RAIL) play(rail, ...from(gun, HEARS.gun * 2));
    if (isShot && make === LIGHTNING) play(bolt, ...from(gun, HEARS.gun));
    const full = make === RAIL ? Math.min(1, load / (chargeOf(one) * 20)) : 0;
    if (full === 1 && wasLoad < load) play(charged, ...from(gun, 6));
    // The slowest one shoots ten times a second.
    const isRoaring = !make && now - shown.shotAt < 170;
    if (shown.isRoaring && !isRoaring) play(echo, ...from(gun, HEARS.gun));
    Object.assign(shown, { heat, load, make, isRoaring, charge: full, isBurning: pulls && make === FLAMES });
    drawFlame(gun, shown, [0, reachOf(one) - BARREL, wideOf(one)], seconds, now);
    const isShooting = !make && now - shown.shotAt < 90, back = isShooting ? 0.12 * Math.random() : 0, out = gun.isUpper ? -1 : 1;
    const [tx, ty] = [gun.x + Math.cos(shown.aim) * (BARREL - 0.4), gun.y + Math.sin(shown.aim) * (BARREL - 0.4)];
    if (isJammed && Math.random() < seconds * 22) shown.smoke.push({ x: tx, y: ty, vx: Math.random() * 2 - 1, vy: out * (1.5 + Math.random() * 2), at: now });
    shown.smoke = shown.smoke.filter((one) => now - one.at < 1100);
    c.save();
    c.translate(gun.x, gun.y);
    if (gunner) drawAim(shown.aim, BARREL + 0.8, reachOf(one), isJammed ? (now % 400 < 200 ? 1 : 0.6) : make === RAIL ? 0 : heat, full, !isMine);
    c.rotate(shown.aim);
    const at = Math.floor(shown.turned) % 8, [wide, deep] = [GUN.wide / GUN.scale, GUN.deep / GUN.scale];
    if (make && OTHERS[make].naturalWidth) {
      c.drawImage(OTHERS[make], -wide / 2 - (make === RAIL ? 0.35 * Math.max(0, 1 - (now - shown.shotAt) / 260) : 0), -deep / 2, wide, deep);
      (make === RAIL ? glowRail : make === LIGHTNING ? glowCoil : glowNozzle)(make === RAIL ? full : pulls ? 1 : 0, heat, now);
    }
    if (!make) GUN.pictures.forEach((picture, i) => {
      if (!picture.naturalWidth || (i === 2 && heat < 0.02)) return;
      // What is too hot blinks until it has cooled down.
      c.globalAlpha = i < 2 ? 1 : isJammed && now % 400 < 200 ? heat * 0.45 : heat;
      c.drawImage(picture, i ? at * GUN.wide : 0, 0, GUN.wide, GUN.deep, -wide / 2 - (i ? back : 0), -deep / 2, wide, deep);
    });
    c.globalAlpha = 1;
    if (isShooting) {
      const long = 1 + Math.random() * 0.9, fire = c.createLinearGradient(BARREL, 0, BARREL + long, 0);
      ["#fff", "#ffc27a", "#d9431f00"].forEach((color, i) => fire.addColorStop(i / 2, color));
      c.fillStyle = fire;
      c.beginPath();
      for (const [x, y] of [[0, -0.35], [long * 0.45, -0.5], [long, 0], [long * 0.45, 0.5], [0, 0.35]]) c.lineTo(BARREL + x, y);
      c.fill();
    }
    c.restore();
    for (const { x, y, vx, vy, at } of shown.smoke) {
      const age = (now - at) / 1100;
      c.globalAlpha = 0.3 * (1 - age);
      c.fillStyle = "#cfd2d8";
      c.beginPath();
      c.arc(x + vx * age, y + vy * age, 0.3 + age * 0.9, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  /** Between the rails: the more it is charged, the whiter and longer, and when it is full, it trembles. After a shot they are red for a moment. */
  function glowRail(full, heat, now) {
    const strong = Math.max(full, heat * 0.5);
    if (strong < 0.02) return;
    c.globalCompositeOperation = "lighter";
    const long = 0.4 + 3.3 * Math.max(full, heat > 0.02 ? 1 : 0), light = c.createLinearGradient(0.4, 0, 0.4 + long, 0), high = 0.16 + (full === 1 ? 0.08 * Math.sin(now / 24) : 0);
    light.addColorStop(0, "#ff4a2600");
    light.addColorStop(0.5, full > 0.6 ? "#ffb05a" : "#ff4a26");
    light.addColorStop(1, full > 0.9 ? "#fff" : "#ffe2b8");
    c.fillStyle = light;
    c.globalAlpha = strong;
    c.fillRect(0.4, -high, long, high * 2);
    c.globalAlpha = strong * 0.35;
    c.fillRect(0.4, -high * 3, long, high * 6);
    // The four coils behind it
    for (const [x, y] of [[-1.29, -0.34], [-0.56, -0.34], [-1.29, 0.34], [-0.56, 0.34]]) halo(x, y, 0.5, full > 0.9 ? "#ffe2b8" : "#ff6a2c", strong);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
  }

  /** Small bolts between the tips of the fork and over the coil, always some, and many while it shoots. */
  function glowCoil(isBusy, heat, now) {
    c.globalCompositeOperation = "lighter";
    halo(3.7, 0, 0.9, "#7fc0ff", 0.25 + 0.6 * isBusy);
    c.strokeStyle = "#dff3ff";
    c.lineWidth = 0.05;
    c.globalAlpha = 0.5 + 0.5 * isBusy;
    if (isBusy || Math.sin(now / 210) + Math.sin(now / 77) > 1.1) jag(3.95, -0.36, 3.95, 0.36, 0.22);
    if (isBusy) for (const x of [1.05, 1.8, 2.5]) jag(x, -0.45, x + 0.4, 0.45, 0.2);
    halo(-0.25, 0, 1.2, "#ff4a26", heat * 0.8);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
  }

  /** The pilot light in the nozzle, and its slits, which glow while it burns and the hotter it is. */
  function glowNozzle(isBusy, heat, now) {
    c.globalCompositeOperation = "lighter";
    halo(3.75, 0, 0.5 + 0.1 * Math.sin(now / 60), "#ff6a2c", 0.45 + 0.5 * isBusy);
    halo(2.2, 0, 1.1, "#ff4a26", Math.max(heat, 0.3 * isBusy));
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
  }

  // ---- Shots ----

  /** How long the page draws a bolt and a beam, in seconds. */
  const GLIMPSE = { bolt: 0.28, beam: 0.4 };
  /** Lightning, from the gun to the first and from there on. It trembles and is gone. */
  function drawBolt({ age, x, y, toX, toY }) {
    // Bright until just before it is gone
    const left = Math.sqrt(Math.max(0, 1 - age / GLIMPSE.bolt));
    if (left <= 0) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    c.lineJoin = "round";
    for (const [wide, color, alpha] of [[1.3, "#3f7fd0", 0.25], [0.45, "#7fc0ff", 0.7], [0.16, "#fff", 1]]) {
      c.strokeStyle = color;
      c.lineWidth = wide * (0.5 + 0.5 * left);
      c.globalAlpha = alpha * left;
      jag(x, y, toX, toY, 0.8);
    }
    halo(toX, toY, 3.2, "#7fc0ff", 0.9 * left);
    halo(toX, toY, 1.1, "#ffffff", left);
    c.restore();
  }

  /** The shot of a rail gun: a line of white heat as wide as what it hits, that gets thin and red. */
  function drawBeam({ age, x, y, toX, toY }) {
    const left = 1 - age / GLIMPSE.beam;
    if (left <= 0) return;
    const gun = GUNS.reduce((best, one) => (Math.hypot(one.x - x, one.y - y) < Math.hypot(best.x - x, best.y - y) ? one : best)), wide = wideOf({ ...view.space.guns[GUNS.indexOf(gun)], make: RAIL });
    c.save();
    c.globalCompositeOperation = "lighter";
    c.lineCap = "round";
    for (const [part, color, alpha] of [[1, "#ff4a26", 0.3], [0.45, "#ffb05a", 0.6], [0.16, "#fff", 1]]) {
      c.strokeStyle = color;
      c.lineWidth = Math.max(0.12, wide * part * left ** 1.5);
      c.globalAlpha = alpha * left;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(toX, toY);
      c.stroke();
    }
    halo(x, y, 3.5, "#ffb05a", left);
    c.restore();
  }

  /** The flames of a gun: puffs that fly as far as it reaches, whiter near the nozzle and redder far away. They are only for the eye, `scorch` in live/guns.blood goes by the cone. */
  function drawFlame(gun, shown, [, reach, wide], seconds, now) {
    const LONG = 480;
    if (shown.isBurning) for (let n = seconds * 170; n > 0; n--) if (n >= 1 || Math.random() < n) shown.flames.push({ way: shown.aim + (Math.random() + Math.random() - 1) * wide * 0.5, far: reach * (0.75 + Math.random() * 0.25), at: now - Math.random() * seconds * 1000, turn: Math.random() * 6 });
    shown.flames = shown.flames.filter(({ at }) => now - at < LONG);
    if (!shown.flames.length) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const { way, far, at, turn } of shown.flames) {
      const part = (now - at) / LONG, long = BARREL + far * (1 - (1 - part) ** 1.4), size = 0.75 + far * (wide * 0.3 + 0.05) * part, x = gun.x + Math.cos(way) * long, y = gun.y + Math.sin(way) * long + Math.sin(turn + part * 5) * 0.3 * part;
      halo(x, y, size, part < 0.22 ? "#ffe2b8" : part < 0.5 ? "#ff9a4a" : part < 0.78 ? "#ff4a26" : "#8a1a14", 0.42 * (1 - part ** 3));
    }
    // Where it comes out, it is one jet.
    if (shown.isBurning) {
      const long = reach * (0.3 + 0.06 * Math.random()), jet = c.createLinearGradient(BARREL, 0, BARREL + long, 0);
      ["#fff", "#ffe2b8", "#ff9a4a80", "#ff4a2600"].forEach((color, i) => jet.addColorStop(i / 3, color));
      c.globalAlpha = 0.85;
      c.translate(gun.x, gun.y);
      c.rotate(shown.aim);
      c.fillStyle = jet;
      c.beginPath();
      c.moveTo(BARREL - 0.3, -0.35);
      c.quadraticCurveTo(BARREL + long * 0.6, -long * wide * 0.35, BARREL + long, 0);
      c.quadraticCurveTo(BARREL + long * 0.6, long * wide * 0.35, BARREL - 0.3, 0.35);
      c.fill();
    }
    c.restore();
  }

  /** A shell and its trail. Where one of theirs will hit the hull, a ring closes in, so that one can get away. */
  function drawShell({ x, y, vx, vy, left, ours, isBig }) {
    // Those of skiffs burn, and light up in ember.
    const isFiery = isBig && !ours;
    isBig &&= ours;
    if (isFiery) halo(x, y, 2, "#ff4a26", 0.75);
    if (isBig) {
      c.save();
      c.globalCompositeOperation = "lighter";
      halo(x, y, 2.6, "#ff8a3c", 0.7);
      c.restore();
    }
    const long = isBig ? 0.13 : ours ? 0.05 : 0.12, trail = c.createLinearGradient(x, y, x - vx * long, y - vy * long);
    trail.addColorStop(0, isBig ? "#fff0d8" : ours ? "#eadccb" : isFiery ? "#ffb070" : "#ff4258");
    trail.addColorStop(1, "#ff425800");
    c.strokeStyle = trail;
    c.lineWidth = thin(isBig ? 0.9 : ours ? 0.22 : 0.5);
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - vx * long, y - vy * long);
    c.stroke();
    const landing = ours ? null : landingOf({ x, y, vx, vy, left });
    if (!landing) return;
    const [toX, toY, soon] = landing;
    c.strokeStyle = "#ff4258";
    c.lineWidth = thin(0.12);
    // It comes up softly, and is clearest just before.
    c.globalAlpha = Math.max(0, Math.min(1, 1.25 - soon * 0.6));
    for (const reach of [0.5, 0.5 + soon * 2]) {
      c.beginPath();
      c.arc(toX, toY, reach, 0, 7);
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  // ---- The cannon ----

  /** The cannon as it is shown: where it points, and when it last shot. */
  const cannonShown = { aim: null, shotAt: -Infinity, load: 0, smoke: [] };
  /** The cannon, from outside. Whoever is at it also sees its shots, as three parts of a ring around it, which fill again while it loads, and which way it still has to turn: to `wanted`. `roof` is how much one sees of it. */
  function drawCannon({ aim, shots, load }, { gunner, isMine, wanted, roof }, seconds, now) {
    const shown = cannonShown, { picture, scale: zoom } = TURRET, { x, y, barrel } = CANNON, since = now - shown.shotAt;
    shown.aim = shown.aim === null ? aim : turn(shown.aim, aim, 1 - Math.exp(-25 * seconds));
    if (load === 0 && shown.load > 0 && gunner) play(charged, ...from(CANNON, 8));
    // A new shell goes in at each third of the way, and first the breech opens.
    if (load > 0 && Math.ceil(load * SHOTS) !== Math.ceil(shown.load * SHOTS)) play(shell, ...from(CANNON, 12));
    shown.load = load;
    if (since < 260) for (let i = 0; i < 2; i++) shown.smoke.push({ way: shown.aim + (Math.random() - 0.5) * 0.24, far: barrel + Math.random() * 2, at: now, speed: 1.5 + Math.random() * 3 });
    shown.smoke = shown.smoke.filter((one) => now - one.at < 1400);
    const alpha = Math.max(roof, 0.9 * Math.max(0, 1 - since / 300));
    c.save();
    c.translate(x, y);
    if (gunner) drawAim(shown.aim, barrel + 1.5, CANNON_REACH, load > 0 ? 0.25 : 0, 0, !isMine);
    if (isMine) {
      // Around where a shot goes off, it blows up what is small.
      c.lineWidth = thin(0.12);
      c.strokeStyle = "#eadccb38";
      c.beginPath();
      c.arc(Math.cos(shown.aim) * CANNON_REACH, Math.sin(shown.aim) * CANNON_REACH, BURST, 0, 7);
      c.stroke();
      // The shots, which go out from the last to the first, and a mark where it is wanted to point
      c.lineCap = "butt";
      for (let i = 0; i < SHOTS; i++) {
        const long = (Math.PI * 2) / SHOTS, from = -Math.PI / 2 + i * long + 0.09, full = load > 0 ? Math.min(1, Math.max(0, (1 - load) * SHOTS - i)) : i < shots ? 1 : 0;
        for (const [part, color] of [[1, "#eadccb38"], [full, load > 0 ? "#eadccb" : "#ff8a3c"]]) {
          if (!part) continue;
          c.lineWidth = part === 1 && color === "#ff8a3c" ? 0.9 : 0.5;
          c.strokeStyle = color;
          c.beginPath();
          c.arc(0, 0, 6.8, from, from + part * (long - 0.18));
          c.stroke();
        }
      }
      if (wanted !== null && Math.abs(turn(0, wanted - aim, 1)) > 0.03) {
        c.lineWidth = 0.5;
        c.strokeStyle = "#eadccb";
        c.beginPath();
        for (const [far, aside] of [[13, -0.035], [14.4, 0], [13, 0.035]]) c.lineTo(Math.cos(wanted + aside) * far, Math.sin(wanted + aside) * far);
        c.stroke();
      }
    }
    c.rotate(shown.aim);
    c.globalAlpha = alpha;
    // It jumps back after a shot, and comes forward again slowly.
    const back = isStill() || since > 900 ? 0 : 0.9 * Math.min(1, since / 40) * (1 - since / 900) ** 2, [wide, deep] = [picture.naturalWidth / zoom, picture.naturalHeight / zoom];
    c.imageSmoothingQuality = "high";
    if (wide) c.drawImage(picture, -wide / 2 - back, -deep / 2, wide, deep);
    if (since < 150) {
      c.globalCompositeOperation = "lighter";
      for (const aside of [-1.15, 0, 1.15]) {
        halo(barrel + 0.8, aside, 3.6, "#ff8a3c", 0.8 * (1 - since / 150));
        halo(barrel + 0.6, aside, 1.6, "#fff0d8", 1 - since / 150);
      }
    }
    c.restore();
    for (const { way, far, at, speed } of shown.smoke) {
      const age = (now - at) / 1400, long = far + speed * age;
      c.globalAlpha = 0.13 * (1 - age);
      c.fillStyle = "#cfd2d8";
      c.beginPath();
      c.arc(x + Math.cos(way) * long, y + Math.sin(way) * long, 0.6 + age * 1.8, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  return { barrels, drawGun, drawBolt, drawBeam, drawShell, drawCannon, cannonShot: (now) => (cannonShown.shotAt = now) };
}
