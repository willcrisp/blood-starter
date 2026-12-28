// Our guns at the sides, the cannon on top, and everything that flies: how they look, and where they point. What they do is in `live/guns.blood`, `live/cannon.blood` and `live/shells.blood`.
//
// Nobody's view is cut off at a gun. Whoever is at one sees a thin line to where its shots end, which gets warmer the hotter the gun is.

import { glows } from "./fire.js";
import { isStill, load, turn } from "./paint.js";
import { CANNON, DEEP, GUNS, halfOf, isInHull } from "./ship.js";
import { bolt, charged, dry, echo, ping, rail, shell } from "./sound.js";
import { CANNON_SUIT, drawSuit } from "./suits.js";

const BARREL = 4;
/** The makes, in the order of `Make` in live/guns.blood, and what each is best at, in one line. */
export const MAKES = [
  { name: "Gatling", line: "Stay on one target for more crits" },
  { name: "Rail gun", line: "Goes through all in a line" },
  { name: "Lightning", line: "Jumps from one to the next" },
  { name: "Flames", line: "Burns all that is close" },
];
export const GATLING = 0, RAIL = 1, LIGHTNING = 2, FLAMES = 3;
/** What `pick` says at the cannon to load, and to hit the right moment while it loads, how far its shots go from its middle, and how far from the hull the flames go at full power, as in live/cannon.blood and live/guns.blood. */
export const RELOAD = 1, FURNACE = 17;
/** Whether R does something: loading early, or hitting the right moment, as long as that can still come. */
export const canReload = ({ shots, mostShots, load, right }) => (shots > 0 ? shots < mostShots : load > right[1] && right[0] > 0);
/** Whether the right moment is now. */
export const isRight = ({ load, right }) => load > 0 && load <= right[0] && load >= right[1];

/** Everything as it is at first, once it has changed, and at full power. `art/gun` makes them, pointing right. */
const graded = (name) => ["", "-1", "-2"].map((grade) => load(`gun-${name}${grade}.webp`));
const SCALE = 80;
/** The turret of each make, by its number. That of the Gatling is without its barrels: those and how they glow have 8 pictures in a row that are a sixth of a turn together. */
const BODIES = ["base", "rail", "lightning", "flame"].map(graded);
const TURNS = { wide: 672, deep: 304, barrels: load("gun-barrels.webp"), hot: load("gun-hot.webp") };
/** Where the barrels are, and how large: `[y, size]`. At full power, there are two of them. */
const PAIRS = [[[0, 1]], [[0, 1]], [[-0.52, 0.75], [0.52, 0.75]]];
/** The turret of the cannon from outside. */
const TURRET = { pictures: graded("cannon"), scale: 60 };
/** How far one hears a gun, and one that charges. */
export const HEARS = { gun: 60, charge: 30 };
/** After so long, in milliseconds, one hears a Gatling that stops. */
const ECHOES = 300;
/** Between two rounds that one hears bounce off, in milliseconds. */
const PINGS = 110;

/** Where one of their shells will hit our hull, `[x, y, seconds]`, or null if it flies past. */
export function landingOf({ x, y, vx, vy, left }) {
  for (let t = 0; t <= left; t += 0.02) if (isInHull(x + vx * t, y + vy * t)) return [x + vx * t, y + vy * t, t];
  return null;
}

const STATS = ["damage", "rate", "chance", "crit", "shots", "pierce", "area"];
const readStats = (next) => Object.fromEntries(STATS.map((name) => [name, next()]));
/** What a spark is, in the order of `Flash` in live/guns.blood. */
export const BOLT = 0, BEAM = 1, CRIT = 2, WILDFIRE = 3, COLLAPSE = 4, UNDERTOW = 5, BLAST = 6, GLANCE = 7;

/** The numbers of the guns, in the order of `put_guns` and `put_cannon` in Blood. `next()` gives the next one. `load` is how much a rail gun has charged, up to 2 with a talent, and for the others 1 while they shoot. `reach` counts from the middle of the gun, `wide` is
 * how far flames go to each side, in radians, `isBlue` whether they are those of a Bunsen burner, `jet` how far that has made a jet of them, up to 1, and `swap` how much is left until it can shoot after it became something else, from 1 down. `arms` is how good each make is, which goes for all guns of it: the `steps` of its path, its `grade`, which is 0, 1 once it has changed and 2 at full power, and its `stats`. Each gun has the `grade` of what it is now. For the cannon, `load` is how much there is still to load, and `right` between which parts of
 * that the right moment is, `burst` how far around it a shell goes off, and its `reach` how far they fly. */
export function readGuns(next) {
  const guns = GUNS.map(() => ({ aim: next(), heat: next(), isJammed: next() === 1, load: next(), make: next(), isChosen: next() === 1, reach: next(), wide: next(), isBlue: next() === 1, jet: next(), swap: next() }));
  const arms = MAKES.map(() => ({ steps: [next(), next(), next()], grade: next(), stats: readStats(next) }));
  const sparks = Array.from({ length: next() }, () => ({ time: next(), age: next(), kind: next(), x: next(), y: next(), toX: next(), toY: next(), size: next(), crits: next() }));
  const cannon = { aim: next(), shots: next(), load: next(), right: [next(), next()], turns: next(), burst: next(), reach: next(), isMissed: next() === 1, isStrong: next() === 1, mostShots: next(), grade: next(), steps: [next(), next(), next(), next(), next()], stats: readStats(next) };
  return { guns: guns.map((gun) => ({ ...gun, grade: arms[gun.make].grade })), arms, sparks, cannon };
}
export const readShells = (next) => Array.from({ length: next() }, () => ({ id: next(), x: next(), y: next(), vx: next(), vy: next(), left: next(), ours: next() === 1, isBig: next() === 1, crits: next(), burst: next(), isLast: next() === 1 }));

export function armory(view, { halo, jag }, { play, from }) {
  const { c } = view;
  /** The thinnest line that one still sees, in units. */
  const thin = (wide) => Math.max(wide, 1.1 / view.scale);

  /** A soft light from a picture, which is quick, for where there are many. */
  function glow(name, x, y, reach, strong) {
    if (strong < 0.02) return;
    c.globalAlpha = Math.min(1, strong);
    c.drawImage(glows[name], x - reach, y - reach, reach * 2, reach * 2);
  }

  // ---- Where they point ----

  /** How long the end of the line is to each side, in units. */
  const END = 9;

  /** Where a gun points and how far it shoots, from its middle: a line that fades on the way out, and at the end a piece of the circle that its shots get to. `warm` is how hot it is, and `full` how much it has charged or loaded, both up to 1. For who isn't at that gun, it `isFaint`, without the end. */
  function drawAim(aim, near, reach, warm, full, isFaint) {
    const color = (alpha) => `rgb(255 ${Math.round(236 - 150 * warm)} ${Math.round(215 - 175 * warm)} / ${alpha})`, line = c.createLinearGradient(near, 0, reach, 0);
    [0, 0.6, 0.25, 0.25].forEach((alpha, i) => line.addColorStop([0, 0.08, 0.6, 1][i], color(alpha)));
    c.save();
    c.rotate(aim);
    c.globalAlpha = isFaint ? 0.25 : 0.7 + 0.3 * warm;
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
        c.strokeStyle = color(1);
        c.lineWidth = thin(0.35);
        c.beginPath();
        c.moveTo(near, 0);
        c.lineTo(near + (reach - near) * full, 0);
        c.stroke();
      }
      // It fades to both sides, so that it reads as a part of something round.
      const long = END / reach, side = Math.sin(long) * reach, end = c.createLinearGradient(0, -side, 0, side);
      [0, 1, 0].forEach((alpha, i) => end.addColorStop(i / 2, color(alpha)));
      c.globalAlpha = 0.95;
      c.lineWidth = thin(0.4);
      c.strokeStyle = end;
      c.beginPath();
      c.arc(0, 0, reach, -long, long);
      c.stroke();
    }
    c.restore();
  }

  // ---- The guns at the sides ----

  /** How each gun is shown: its make, where it points, how far its barrels are turned, in pictures, and how fast, how hot it was, when it last shot, and the smoke that rises from it. */
  const barrels = GUNS.map(() => ({ aim: null, turned: 0, spin: 0, heat: 0, load: 0, shotAt: 0, smoke: [], make: 0, isRoaring: false, roarAt: 0, charge: 0, isBurning: false, isBlue: false, jet: 0, long: 0, wide: 0, flames: [], ring: [] }));

  /** One of them. The barrels of a Gatling turn while it shoots, and glow the hotter they are. When a gun is too hot, it smokes until it is cold. `isMine` is for who is at it. */
  function drawGun(gun, one, shown, gunner, isMine, seconds, now) {
    const { aim, heat, isJammed, load, make, reach, wide: flares, isBlue, jet, grade, swap } = one, pulls = Boolean(gunner?.grab && !isJammed && !swap), wasLoad = shown.load;
    shown.aim = shown.aim === null ? aim : shown.aim + (aim - shown.aim) * (1 - Math.exp(-25 * seconds));
    const isTurning = pulls && !make;
    shown.spin += ((isTurning ? 170 : 0) - shown.spin) * (1 - Math.exp(-(isTurning ? 8 : 2) * seconds));
    // With more than 3 pictures at once, they would seem to turn the other way.
    shown.turned += Math.min(3, shown.spin * seconds);
    // With a talent, a rail gun can be charged twice over.
    const full = make === RAIL ? Math.min(1, load) : 0, over = make === RAIL ? Math.max(0, load - 1) : 0, isRoaring = isTurning && load === 1;
    if (isRoaring && !shown.isRoaring) shown.roarAt = now;
    if (((full === 1 && wasLoad < 1) || (over === 1 && wasLoad < 2)) && shown.make === make) play(charged, ...from(gun, 6));
    // Nothing comes back from only a few rounds. Right after the trigger, the server can also be a moment behind us.
    if (shown.isRoaring && !isRoaring && now - shown.roarAt > ECHOES) play(echo, ...from(gun, HEARS.gun));
    Object.assign(shown, { heat, load, make, isRoaring, charge: full, isBurning: pulls && make === FLAMES, isBlue });
    // A jet grows in steps in Blood, and evenly here.
    const follows = shown.long ? 1 - Math.exp(-14 * seconds) : 1;
    for (const [name, to] of [["jet", jet], ["long", reach - BARREL], ["wide", flares * 2]]) shown[name] += (to - shown[name]) * follows;
    drawFlame(gun, shown, shown.long, shown.wide, seconds, now);
    drawFurnace(shown, shown.isBurning && grade === 2, seconds, now);
    const back = isRoaring ? 0.12 * Math.random() : 0, out = gun.isUpper ? -1 : 1;
    const [tx, ty] = [gun.x + Math.cos(shown.aim) * (BARREL - 0.4), gun.y + Math.sin(shown.aim) * (BARREL - 0.4)];
    if (isJammed && Math.random() < seconds * 22) shown.smoke.push({ x: tx, y: ty, vx: Math.random() * 2 - 1, vy: out * (1.5 + Math.random() * 2), at: now });
    shown.smoke = shown.smoke.filter((one) => now - one.at < 1100);
    c.save();
    c.translate(gun.x, gun.y);
    if (gunner) drawAim(shown.aim, BARREL + 0.8, reach, isJammed ? (now % 400 < 200 ? 1 : 0.6) : make === RAIL ? 0 : heat, full, !isMine);
    c.rotate(shown.aim);
    c.imageSmoothingQuality = "high";
    const picture = BODIES[make][grade], [wide, deep] = [picture.naturalWidth / SCALE, picture.naturalHeight / SCALE], kick = make === RAIL ? 0.35 * Math.max(0, 1 - (now - shown.shotAt) / 260) : 0;
    if (wide) c.drawImage(picture, -wide / 2 - kick, -deep / 2, wide, deep);
    if (make) (make === RAIL ? glowRail : make === LIGHTNING ? glowCoil : glowNozzle)(make === RAIL ? full : pulls ? 1 : 0, heat, now, make === FLAMES ? isBlue : over);
    else for (const [y, size] of PAIRS[grade]) {
      const at = Math.floor(shown.turned) % 8, high = (TURNS.deep / SCALE) * size;
      for (const [picture, strong] of [[TURNS.barrels, 1], [TURNS.hot, isJammed && now % 400 < 200 ? heat * 0.45 : Math.max(heat, isRoaring && grade === 2 ? 0.35 : 0)]]) {
        if (!picture.naturalWidth || strong < 0.02) continue;
        c.globalAlpha = strong;
        c.drawImage(picture, at * TURNS.wide, 0, TURNS.wide, TURNS.deep, -TURNS.wide / SCALE / 2 - back, y - high / 2, TURNS.wide / SCALE, high);
      }
    }
    c.globalAlpha = 1;
    if (isRoaring && Math.random() < 0.8) for (const [y, size] of PAIRS[grade]) {
      const long = (1 + Math.random() * 0.9) * (1 + grade * 0.3), fire = c.createLinearGradient(BARREL, 0, BARREL + long, 0);
      ["#fff", "#ffc27a", "#d9431f00"].forEach((color, i) => fire.addColorStop(i / 2, color));
      c.fillStyle = fire;
      c.beginPath();
      for (const [dx, dy] of [[0, -0.35], [long * 0.45, -0.5], [long, 0], [long * 0.45, 0.5], [0, 0.35]]) c.lineTo(BARREL + dx, y + dy * size);
      c.fill();
    }
    c.restore();
    drawSuit(c, make, gun.x, gun.y, 1.9);
    // It is being changed: a ring around it that closes until it can shoot.
    if (swap > 0) {
      c.lineWidth = thin(0.35);
      for (const [color, to] of [["#0b0c0fa0", 1], ["#ff8a3c", 1 - swap]]) {
        c.strokeStyle = color;
        c.beginPath();
        c.arc(gun.x, gun.y, 3.4, -Math.PI / 2, (to * 2 - 0.5) * Math.PI);
        c.stroke();
      }
    }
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

  /** Between the rails: the more it is charged, the whiter and longer, and when it is full, it trembles. Charged `over` that, up to 1, it gets wide and spits sparks. After a shot they are red for a moment. */
  function glowRail(full, heat, now, over) {
    const strong = Math.max(full, heat * 0.5);
    if (strong < 0.02) return;
    c.globalCompositeOperation = "lighter";
    const long = 0.4 + 3.3 * Math.max(full, heat > 0.02 ? 1 : 0), light = c.createLinearGradient(0.4, 0, 0.4 + long, 0), high = 0.16 + (full === 1 ? 0.08 * Math.sin(now / 24) : 0) + 0.3 * over;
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
    if (over > 0) {
      halo(3.6, 0, 0.6 + 1.6 * over, "#ffe2b8", 0.9 * over);
      c.strokeStyle = "#fff";
      c.lineWidth = 0.06;
      c.globalAlpha = over;
      for (const x of [0.8, 2, 3.2]) if (Math.random() < 0.6) jag(x, -0.5, x + 0.5, 0.5, 0.25);
    }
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
  function glowNozzle(isBusy, heat, now, isBlue) {
    c.globalCompositeOperation = "lighter";
    halo(3.75, 0, 0.5 + 0.1 * Math.sin(now / 60), isBlue ? "#4f8bff" : "#ff6a2c", 0.45 + 0.5 * isBusy);
    halo(2.2, 0, 1.1, "#ff4a26", Math.max(heat, 0.3 * isBusy));
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
  }

  // ---- Shots ----

  /** How long the page draws each kind of spark, in seconds. Blood forgets them after 0.4. */
  const GLIMPSE = [0.28, 0.4, 0.24, 0.36, 0, 0.4, 0, 0.3];
  function drawSpark(spark, now) {
    const left = 1 - spark.age / GLIMPSE[spark.kind];
    if (!(left > 0) || left > 1) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    [drawBolt, drawBeam, drawCrit, drawLeap, null, drawUndertow, null, drawGlance][spark.kind]?.(spark, left, now);
    c.restore();
  }

  /** Lightning, from the gun to the first and from there on. It trembles and is gone. */
  function drawBolt({ x, y, toX, toY, size, crits }, part) {
    // Bright until just before it is gone
    const left = Math.sqrt(part);
    c.lineJoin = "round";
    for (const [wide, color, alpha] of [[1.3, "#3f7fd0", 0.25], [0.45, "#7fc0ff", 0.7], [0.16, "#fff", 1]]) {
      c.strokeStyle = color;
      c.lineWidth = thin(wide * (0.5 + 0.5 * left) * (crits ? 1.6 : 1));
      c.globalAlpha = alpha * left;
      jag(x, y, toX, toY, 0.8);
    }
    glow("pale", toX, toY, 3 + size, 0.7 * left);
    glow("pale", toX, toY, 1.1, left);
  }

  /** The shot of a rail gun: a line of white heat as wide as what it hits, that gets thin and red. */
  function drawBeam({ x, y, toX, toY, size, crits }, left) {
    c.lineCap = "round";
    for (const [part, color, alpha] of [[1, "#ff4a26", 0.3], [0.45, "#ffb05a", 0.6], [0.16, "#fff", 1]]) {
      c.strokeStyle = color;
      c.lineWidth = thin(size * 2 * (crits ? 1.5 : 1) * part * left ** 1.5);
      c.globalAlpha = alpha * left;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(toX, toY);
      c.stroke();
    }
    glow("yellow", x, y, 3.5, left);
  }

  /** A crit: a white star, larger when it went off among the others, or was one twice over. */
  function drawCrit({ x, y, size, crits }, left) {
    const long = (2.2 + Math.min(3, crits) * 0.9) * (0.5 + 0.5 * left);
    if (size > 0) glow("yellow", x, y, size * (1.4 - 0.5 * left), 0.75 * left);
    glow("white", x, y, long * 0.8, left);
    c.globalAlpha = left;
    c.fillStyle = "#fff6e8";
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const way = (i * Math.PI) / 4 + 0.4, far = i % 2 ? long * 0.13 : long;
      c.lineTo(x + Math.cos(way) * far, y + Math.sin(way) * far);
    }
    c.fill();
  }

  /** What does next to nothing to armor bounces off it: a cold streak that flies away, and no fire where it hit. */
  function drawGlance({ x, y, toX, toY }, left) {
    const part = 1 - left, from = part ** 0.7, to = Math.min(1, from + 0.45 * left + 0.05), at = (much) => [x + (toX - x) * much, y + (toY - y) * much];
    c.lineCap = "round";
    for (const [wide, color, alpha] of [[0.9, "#7f93ad", 0.35], [0.32, "#f2f6ff", 1]]) {
      c.strokeStyle = color;
      c.lineWidth = thin(wide);
      c.globalAlpha = alpha * Math.min(1, left * 1.6);
      c.beginPath();
      c.moveTo(...at(from));
      c.lineTo(...at(to));
      c.stroke();
    }
    glow("white", x, y, 0.9, 0.8 * left ** 2);
  }

  /** Fire leaps from one that died to the next. */
  function drawLeap({ x, y, toX, toY }, left) {
    const part = 1 - left;
    for (let i = 0; i < 7; i++) {
      const at = Math.min(1, part * 1.8) * (1 - i * 0.12);
      if (at > 0) glow(i < 2 ? "white" : i < 4 ? "yellow" : "ember", x + (toX - x) * at, y + (toY - y) * at, 1.1 + i * 0.3, left * (0.9 - i * 0.1));
    }
  }

  /** Everything is drawn to where the cannon hit: thin rings that close in. */
  function drawUndertow({ x, y, size }, left) {
    c.strokeStyle = "#ffe2b8";
    for (const late of [0, 0.22]) {
      const far = size * Math.max(0, left - late) ** 1.4;
      c.globalAlpha = 0.5 * Math.min(1, (1 - left) * 4);
      c.lineWidth = thin(0.25);
      c.beginPath();
      c.arc(x, y, far, 0, 7);
      c.stroke();
    }
  }

  /** The colors of flames, from the nozzle on, as names in `glows`, and those of the one jet that comes out. A Bunsen burner makes them blue. */
  const HEATS = [["white", "yellow", "ember"], ["pale", "blue", "blue"]], JETS = [["#fff", "#ffe2b8", "#ff9a4a80", "#ff4a2600"], ["#fff", "#bfe0ff", "#4f8bff80", "#2f6bff00"]];
  /** The jet of a Bunsen burner from the inside out: how wide each part is, and how far it goes, in parts of the whole, its color, and how strong it is. */
  const CONES = [[1, 1, "#1f4fe0", 0.3], [0.62, 0.94, "#2f7bff", 0.45], [0.34, 0.8, "#7fc0ff", 0.7], [0.15, 0.62, "#ffffff", 0.95]];

  /** The flames of a gun: puffs that fly as far as it reaches, whiter near the nozzle and redder far away. They are only for the eye, `scorch` in live/guns.blood goes by the cone. */
  function drawFlame(gun, shown, reach, wide, seconds, now) {
    const LONG = 480;
    if (shown.isBurning) for (let n = seconds * 170; n > 0; n--) if (n >= 1 || Math.random() < n) shown.flames.push({ way: shown.aim + (Math.random() + Math.random() - 1) * wide * 0.5, far: reach * (0.75 + Math.random() * 0.25), at: now - Math.random() * seconds * 1000, turn: Math.random() * 6 });
    shown.flames = shown.flames.filter(({ at }) => now - at < LONG);
    if (!shown.flames.length) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    const heats = HEATS[shown.isBlue ? 1 : 0];
    for (const { way, far, at, turn } of shown.flames) {
      const part = (now - at) / LONG, long = BARREL + far * (1 - (1 - part) ** 1.4), size = 0.75 + far * (wide * 0.3 + 0.05 * (1 - shown.jet)) * part, x = gun.x + Math.cos(way) * long, y = gun.y + Math.sin(way) * long + Math.sin(turn + part * 5) * 0.3 * part;
      glow(heats[part < 0.34 ? 0 : part < 0.5 ? 1 : 2], x, y, size * 1.1, 0.42 * (1 - part ** 3) * (1 - 0.55 * shown.jet));
    }
    if (shown.isBurning && shown.jet > 0.02) drawJet(gun, shown, reach, wide, now);
    // Where it comes out, it is one jet.
    if (shown.isBurning) {
      const long = reach * (0.3 + 0.06 * Math.random()), jet = c.createLinearGradient(BARREL, 0, BARREL + long, 0);
      JETS[shown.isBlue ? 1 : 0].forEach((color, i) => jet.addColorStop(i / 3, color));
      c.globalAlpha = 0.85 * (1 - shown.jet);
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

  /** The jet that a Bunsen burner makes of its flames: cones in each other, white inside and blue outside, with bright knots that stand still in it, as in a cutting torch. It roars, so its edges tremble. */
  function drawJet(gun, shown, reach, wide, now) {
    const { jet } = shown, half = (x) => 0.3 + (0.55 + x * reach * wide * 0.32) * Math.min(1, x * 9), STEPS = 26;
    c.save();
    c.translate(gun.x, gun.y);
    c.rotate(shown.aim);
    for (const [part, far, color, strong] of CONES) {
      const long = reach * far * (0.97 + 0.03 * Math.random()), light = c.createLinearGradient(BARREL, 0, BARREL + long, 0);
      [[0, color], [0.55, color], [1, color + "00"]].forEach(([at, one]) => light.addColorStop(at, one));
      c.fillStyle = light;
      c.globalAlpha = strong * jet;
      c.beginPath();
      for (const side of [-1, 1]) for (let i = 0; i <= STEPS; i++) {
        const x = (side < 0 ? i : STEPS - i) / STEPS, waves = Math.sin(x * 34 - now / 21 + side) + Math.sin(x * 57 - now / 13 + part * 9);
        // The tip is pointed.
        c.lineTo(BARREL - 0.3 + x * long, side * half(x * far) * part * (1 + 0.09 * waves) * Math.sqrt(1 - x ** 5));
      }
      c.fill();
    }
    for (let i = 0; i < 7; i++) {
      const x = 0.05 + i * 0.085, size = half(x) * (1.5 - i * 0.09) * (0.94 + 0.12 * Math.random());
      glow("pale", BARREL + x * reach, 0, size, 0.75 * jet * (1 - i / 8));
    }
    c.restore();
  }

  /** Flames at full power: fire comes out all around the hull, and goes `FURNACE` far. */
  function drawFurnace(shown, isOn, seconds, now) {
    const LONG = 620;
    if (isOn) for (let n = seconds * 480; n > 0; n--) if (n >= 1 || Math.random() < n) {
      // From the stern to the bow, on both sides, and off the two ends
      const x = -32 + Math.random() * 134, side = Math.random() < 0.5 ? -1 : 1, half = halfOf(x), lean = ((x - 35) / 67) ** 3;
      shown.ring.push({ x, y: DEEP / 2 + side * half * 0.92, way: Math.atan2(side, lean * 1.6 + (Math.random() - 0.5) * 0.7), far: FURNACE * (0.7 + Math.random() * 0.35), at: now - Math.random() * seconds * 1000 });
    }
    shown.ring = shown.ring.filter(({ at }) => now - at < LONG);
    if (!shown.ring.length) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    const heats = HEATS[shown.isBlue ? 1 : 0];
    for (const { x, y, way, far, at } of shown.ring) {
      const part = (now - at) / LONG, long = far * (1 - (1 - part) ** 1.6);
      glow(heats[part < 0.16 ? 0 : part < 0.45 ? 1 : 2], x + Math.cos(way) * long, y + Math.sin(way) * long, 2 + 5.5 * part, 0.42 * (1 - part ** 3));
    }
    c.restore();
  }

  /** The shell that will be a black hole: dark, with a bright edge. */
  function drawSeed(x, y) {
    c.save();
    c.globalCompositeOperation = "lighter";
    glow("yellow", x, y, 5, 0.9);
    glow("white", x, y, 2.4, 1);
    c.restore();
    c.fillStyle = "#000";
    c.beginPath();
    c.arc(x, y, 0.9, 0, 7);
    c.fill();
  }

  /** A shell and its trail. Where one of theirs will hit the hull, a ring closes in, so that one can get away. */
  function drawShell({ x, y, vx, vy, left, ours, isBig, crits, isLast }) {
    // Those of skiffs burn, and light up in ember.
    const isFiery = isBig && !ours;
    isBig &&= ours;
    if (isFiery) halo(x, y, 2, "#ff4a26", 0.75);
    if (isBig && isLast) drawSeed(x, y);
    else if (isBig) {
      c.save();
      c.globalCompositeOperation = "lighter";
      halo(x, y, 2.6, "#ff8a3c", 0.7);
      c.restore();
    }
    const long = isBig ? 0.13 : ours ? (crits ? 0.09 : 0.05) : 0.12, trail = c.createLinearGradient(x, y, x - vx * long, y - vy * long);
    trail.addColorStop(0, isBig ? "#fff0d8" : ours ? (crits ? "#ffffff" : "#eadccb") : isFiery ? "#ffb070" : "#ff4258");
    trail.addColorStop(1, ours && crits ? "#ff8a3c00" : "#ff425800");
    c.strokeStyle = trail;
    c.lineWidth = thin(isBig ? 0.9 : ours ? (crits ? 0.45 : 0.22) : 0.5);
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

  /** The cannon as it is shown: where it points, when it last shot, how it loads, and when the right moment was hit or missed. */
  const cannonShown = { aim: null, shotAt: -Infinity, load: 0, isMissed: false, goodAt: -Infinity, badAt: -Infinity, smoke: [] };
  /** The ring of its shots, how far from the middle, and where a load begins on it: at the top. */
  const RING = 12.5, TOP = -Math.PI / 2;
  function arc(far, from, to, wide, color) {
    if (to <= from) return;
    c.lineWidth = wide;
    c.strokeStyle = color;
    c.beginPath();
    c.arc(0, 0, far, from, to);
    c.stroke();
  }

  /** Around whoever is at the cannon: a part of a ring for each shot. While it loads, a needle goes around, and where the right moment is, there is a bright part. Pressed there, everything is loaded at once. */
  function drawLoad(cannon, now) {
    const { shots, mostShots, load, right, isStrong, isMissed } = cannon, all = Math.PI * 2, good = 1 - (now - cannonShown.goodAt) / 450, bad = 1 - (now - cannonShown.badAt) / 450;
    c.lineCap = "butt";
    arc(RING, 0, all, 2.1, "#0b0c0fa0");
    if (load > 0) {
      const at = TOP + (1 - load) * all, from = TOP + (1 - right[0]) * all, to = TOP + (1 - right[1]) * all, isNow = isRight(cannon);
      arc(RING, TOP, at, 0.6, isMissed ? "#8f8a86" : "#eadccb");
      if (right[0] > 0 && load > right[1]) {
        arc(RING, from, to, isNow ? 2.1 : 1.6, isNow ? "#ffe2b8" : "#ff8a3c");
        if (isNow) arc(RING, from, to, 3.4, "#ff8a3c50");
      }
      // The needle
      c.lineWidth = thin(0.6);
      c.strokeStyle = isMissed ? "#a2a2a2" : "#fff";
      c.beginPath();
      for (const far of [RING - 1.9, RING + 1.9]) c.lineTo(Math.cos(at) * far, Math.sin(at) * far);
      c.stroke();
    } else for (let i = 0; i < mostShots; i++) {
      // They go out from the last to the first.
      const long = all / mostShots, from = TOP + i * long + 0.06, isOn = i < shots;
      if (isOn && isStrong) arc(RING, from, from + long - 0.12, 2.6, "#ff8a3c50");
      arc(RING, from, from + long - 0.12, isOn ? 1.1 : 0.4, isOn ? (isStrong ? "#ffe2b8" : "#ff8a3c") : "#eadccb50");
    }
    if (good > 0) arc(RING + (1 - good) * 6, 0, all, 1.6 * good, "#ffe2b8");
    if (bad > 0) arc(RING, 0, all, 1.2 * bad, "#ff4258");
  }

  /** The cannon, from outside. Whoever is at it also sees its shots, and which way it still has to turn: to `wanted`. `roof` is how much one sees of it. */
  function drawCannon(cannon, { gunner, isMine, wanted, roof }, seconds, now) {
    const { aim, shots, load, grade, burst, reach, isStrong, isMissed, mostShots } = cannon, shown = cannonShown, { pictures, scale: zoom } = TURRET, picture = pictures[grade], { x, y, barrel } = CANNON, since = now - shown.shotAt;
    shown.aim = shown.aim === null ? aim : turn(shown.aim, aim, 1 - Math.exp(-25 * seconds));
    if (load === 0 && shown.load > 0) {
      if (isStrong) {
        shown.goodAt = now;
        play(shell, ...from(CANNON, 12));
      }
      if (gunner) play(charged, ...from(CANNON, isStrong ? 14 : 8));
    }
    if (isMissed && !shown.isMissed) {
      shown.badAt = now;
      play(dry, ...from(CANNON, 12));
    }
    // A new shell goes in at each part of the way, and first the breech opens.
    if (load > 0 && Math.ceil(load * mostShots) !== Math.ceil(shown.load * mostShots)) play(shell, ...from(CANNON, 12));
    Object.assign(shown, { load, isMissed });
    if (since < 260) for (let i = 0; i < 2; i++) shown.smoke.push({ way: shown.aim + (Math.random() - 0.5) * 0.24, far: barrel + Math.random() * 2, at: now, speed: 1.5 + Math.random() * 3 });
    shown.smoke = shown.smoke.filter((one) => now - one.at < 1400);
    const alpha = Math.max(roof, 0.9 * Math.max(0, 1 - since / 300));
    c.save();
    c.translate(x, y);
    if (gunner) drawAim(shown.aim, barrel + 1.5, reach, load > 0 ? 0.25 : 0, 0, !isMine);
    if (isMine) {
      // Around where a shot goes off, it hits everyone.
      c.lineWidth = thin(0.12);
      c.strokeStyle = "#eadccb38";
      c.beginPath();
      c.arc(Math.cos(shown.aim) * reach, Math.sin(shown.aim) * reach, burst, 0, 7);
      c.stroke();
      drawLoad(cannon, now);
      if (wanted !== null && Math.abs(turn(0, wanted - aim, 1)) > 0.03) {
        c.lineWidth = 0.5;
        c.strokeStyle = "#eadccb";
        c.beginPath();
        for (const [far, aside] of [[16.6, -0.03], [18, 0], [16.6, 0.03]]) c.lineTo(Math.cos(wanted + aside) * far, Math.sin(wanted + aside) * far);
        c.stroke();
      }
    }
    c.rotate(shown.aim);
    c.globalAlpha = alpha;
    // It jumps back after a shot, and comes forward again slowly.
    const back = isStill() || since > 900 ? 0 : 0.9 * Math.min(1, since / 40) * (1 - since / 900) ** 2, [wide, deep] = [picture.naturalWidth / zoom, picture.naturalHeight / zoom];
    c.imageSmoothingQuality = "high";
    if (wide) c.drawImage(picture, -wide / 2 - back, -deep / 2, wide, deep);
    if (grade === 2 || isStrong) {
      // What waits in the barrel in the middle
      c.globalCompositeOperation = "lighter";
      const strong = (grade === 2 && shots === 1 ? 1 : 0.45) * (0.85 + 0.15 * Math.sin(now / 90));
      if (shots) for (const far of [4.2, 5.8, 7.4, barrel]) halo(far, 0, far === barrel ? 1.7 : 1.1, "#ff8a3c", alpha * strong);
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = alpha;
    }
    if (since < 150) {
      c.globalCompositeOperation = "lighter";
      for (const aside of [-1.15, 0, 1.15]) {
        halo(barrel + 0.8, aside, 3.6, "#ff8a3c", 0.8 * (1 - since / 150));
        halo(barrel + 0.6, aside, 1.6, "#fff0d8", 1 - since / 150);
      }
    }
    c.rotate(-shown.aim);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = alpha;
    drawSuit(c, CANNON_SUIT, 0, 0, 2.6);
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

  /** When one last heard a round bounce off, for they come many times a second. */
  let pingAt = 0;
  /** What has just been shot, once for each: the guns jump back, and one hears them. */
  function notice(sparks, now) {
    for (const kind of [BOLT, BEAM]) {
      const [spark] = sparks.filter((one) => one.kind === kind);
      if (!spark) continue;
      const far = (gun) => Math.hypot(gun.x - spark.x, gun.y - spark.y), gun = far(GUNS[0]) < far(GUNS[1]) ? GUNS[0] : GUNS[1];
      if (kind === BEAM) barrels[GUNS.indexOf(gun)].shotAt = now;
      play(kind === BEAM ? rail : bolt, ...from(gun, HEARS.gun * (kind === BEAM ? 2 : 1)));
    }
    const off = sparks.find(({ kind }) => kind === GLANCE);
    if (off && now - pingAt > PINGS) {
      pingAt = now;
      play(ping, ...from(off, HEARS.gun));
    }
  }

  return { barrels, drawGun, drawSpark, drawShell, drawCannon, notice, cannonShot: (now) => (cannonShown.shotAt = now) };
}
