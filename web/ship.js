// The ship for three: where everything is, and how it is drawn. The places are those of `live/ship.blood`, so change them together. What moves on it is in the other files.

import { glows } from "./fire.js";
import { isStill, load, shrink } from "./paint.js";
import { door as slide } from "./sound.js";

export const WIDE = 76, DEEP = 22, BOW = 8;
/** How near to a post one has to be. */
export const SEAT_REACH = 2.6;
export const SEAT = { x: 69, y: 11 }, WHEEL = { x: 71.5, y: 11 };
/** Our guns: what each turns around, and where to stand. */
export const GUNS = [[42, -1.5, 42, 3], [42, 23.5, 42, 19]].map(([x, y, sx, sy]) => ({ x, y, isUpper: y < 0, stand: { x: sx, y: sy } }));
/** The cannon, in the room above the hall. `barrel` is how far its shots leave from its middle. */
export const CANNON = { x: 38, y: 11, stand: { x: 38, y: 11 }, barrel: 9 };
/** The stairs up to it. `halfway` is where one comes to the other floor. */
export const STAIRS = { x: 42.5, y: 9.95, wide: 6.5, deep: 2.1, halfway: 45.75 };
/** Where to stand to repair the hull, and its console. */
export const REPAIR = { x: 3.2, y: 11 }, REPAIR_DESK = { x: 0.8, y: 11 };
/** Where crates go, in the order of `Station` in live/crates.blood, and where the word for each is on the floor. */
export const DROPS = [{ x: 11.5, y: 11, name: "Ship", at: [11.5, 13.4] }, { x: 21.5, y: 17.5, name: "Guns", at: [21.5, 15.2] }, { x: 65.3, y: 14.3, name: "Crew", at: [65.3, 16.7] }];
export const REACTORS = [{ x: 5, y: 5 }, { x: 5, y: 17 }], CORE = 1.6, LIGHT = 7;
/** The hatch in the hull, where crates come into the airlock. */
export const HATCH = { x0: 19.1, x1: 23.9, long: 1600 };
/** Where flames come out, `[x, y, half their width]`: from the engines, from the bow to brake, and from the upper side of the hull. The lower side is the same. */
const ENGINES = [[-32.9, -4.1, 3.4], [-32.9, 26.1, 3.4], [-28, 7.5, 2.6], [-28, 14.5, 2.6]], BRAKES = [[103, 7.3, 0.9], [103, 14.7, 0.9]], SIDES = [[-10, -9, 1.2], [84, -1.2, 1.2]];
const SHIELD = { x: 35, long: 80, wide: 27 };
/** Doors open by themselves and stop nobody, so only the page knows of them: the middle of each, and how far it goes to both sides. */
const DOORS = [{ x: 14.5, y: 11, half: 3.5 }, { x: 56.5, y: 11, half: 3.5 }], DOOR = { picture: load("door.webp"), scale: 80, wide: 1, half: 3.5, opens: 5, hears: 30 };
/** The room of the cannon, without its roof. */
const LOFT = { picture: load("loft.webp"), scale: 40, x: 31, y: 4 };

/** The rooms, `[x0, y0, x1, y1]`: the engine room, the airlock, the helm and the hall. */
const ROOMS = [[0, 0, 14.5, 22], [14.5, 0, 28.5, 7], [56.5, 0, 76, 22], [14.5, 0, 56.5, 22]];
/** The walls, and then what stands in the way: piles along the hull, the consoles, the bench of the workstation and the rack. */
const WALLS = [[14, 0, 1, 7.5], [14, 14.5, 1, 7.5], [56, 0, 1, 7.5], [56, 14.5, 1, 7.5], [28, 0, 1, 7.5], [15, 6.5, 3.5, 1], [24.5, 6.5, 3.5, 1]];
const THINGS = [[29, 0, 5, 1.2], [30, 20.8, 5, 1.2], [47, 20.8, 6, 1.2], [57, 0, 1.3, 4.5], [57, 17.8, 1.2, 4.2], [60.4, 2.6, 2.3, 4], [60.4, 15.4, 2.3, 4], [0, 9.4, 1.6, 3.2], [16.5, 20.7, 10, 1.3], [48.5, 0, 6.5, 1.2]];
/** The edge of the deck. */
const BOARD = [[0, 0], [WIDE - BOW, 0], [WIDE, BOW], [WIDE, DEEP - BOW], [WIDE - BOW, DEEP], [0, DEEP]];

/** Pictures of the ship from straight above, without its roof: `{ src, scale, x, y }`, with so many pixels for a unit and the place of their corner on the deck. First the whole ship, and then pieces of the
 * deck, which are sharper. As long as there are none, `drawPlain` stands in for them. */
const PICTURES = [].map((one) => ({ ...one, picture: load(one.src) }));

/** How far the hull reaches to each side of its middle, `half_of_hull` in live/ship.blood. */
export const halfOf = (x) => (x < 12 ? 20 : x < 80 ? 14 : 14 - (10 * (x - 80)) / 23);
export const isInHull = (x, y) => x > -33 && x < 103 && Math.abs(y - DEEP / 2) < halfOf(x);

export const roomAt = ({ x, y }) => ROOMS.findIndex(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1);
/** Whether foam gets from one place to another nearby: there is no wall in between. */
export function isOpen(a, b) {
  for (let i = 0; i <= 8; i++) {
    const [x, y] = [a.x + ((b.x - a.x) * i) / 8, a.y + ((b.y - a.y) * i) / 8];
    if (WALLS.some(([wx, wy, wide, deep]) => x > wx && x < wx + wide && y > wy && y < wy + deep)) return false;
  }
  return true;
}
export const isOnStairs = ({ x, y }) => x > STAIRS.x && x < STAIRS.x + STAIRS.wide && y > STAIRS.y && y < STAIRS.y + STAIRS.deep;

/** How many puffs a flame of an engine has at a time. */
const PUFFS = 26;

/** `view` is what `hold.js` says about the screen, and `tools` are from `paint.js`. */
export function ship(view, { halo }, { play, from }) {
  const { c } = view;
  /** The pictures as large as they are drawn now. */
  let sheets = [], plain = null;

  /** Call it when the size of the screen has changed. */
  function resize() {
    sheets = PICTURES.filter(({ picture }) => picture.naturalWidth).map(({ picture, scale, x, y }, i) => {
      const to = Math.min((i ? view.base : view.wide * 1.2) * devicePixelRatio, scale);
      return { canvas: shrink(picture, to / scale), scale: to, x, y };
    });
  }
  /** Resolves with each picture that has come. */
  const onload = (then) => PICTURES.forEach(({ picture }) => picture.decode().then(then, () => {}));

  /** A plain ship, until there are pictures: the hull in dark steel, a lighter deck, and boxes for what stands there. */
  function drawPlain() {
    plain ??= (() => {
      const zoom = 20, canvas = Object.assign(document.createElement("canvas"), { width: 140 * zoom, height: 42 * zoom }), d = canvas.getContext("2d");
      d.setTransform(zoom, 0, 0, zoom, 34 * zoom, 10 * zoom);
      const path = (points) => {
        d.beginPath();
        for (const [x, y] of points) d.lineTo(x, y);
        d.closePath();
      }, both = (upper) => [...upper, ...upper.map(([x, y]) => [x, DEEP - y]).reverse()];
      const steel = d.createLinearGradient(0, -9, 0, 31);
      ["#4a505c", "#2b3039", "#1a1d24"].forEach((color, i) => steel.addColorStop(i / 2, color));
      // The engines and the nozzles, then the hull
      d.fillStyle = "#14161b";
      for (const [x, y, half] of ENGINES) d.fillRect(x, y - half, 8, half * 2);
      path(both([[-28, -8.4], [-8, -9], [10, -7.5], [14, -3], [78, -3], [103, 6.6], [103, 8]]));
      d.fillStyle = steel;
      d.fill();
      d.lineWidth = 0.25;
      d.strokeStyle = "#747c8a";
      d.stroke();
      d.strokeStyle = "#0c0e12";
      d.lineWidth = 0.15;
      for (let x = -20; x < 95; x += 7.5) {
        d.beginPath();
        d.moveTo(x, 11 - halfOf(x));
        d.lineTo(x, 11 + halfOf(x));
        d.save();
        d.clip;
        d.restore();
      }
      d.fillStyle = "#7d1c24";
      d.fillRect(-14, -8.2, 12, 1.2);
      d.fillRect(-14, 29, 12, 1.2);
      // The deck, a room at a time
      d.save();
      path(BOARD);
      d.fillStyle = "#23262d";
      d.fill();
      d.clip();
      for (const [i, color] of [[3, "#2b2f37"], [0, "#2a2427"], [1, "#262c33"], [2, "#262c35"]]) {
        const [x0, y0, x1, y1] = ROOMS[i];
        d.fillStyle = color;
        d.fillRect(x0, y0, x1 - x0, y1 - y0);
      }
      d.strokeStyle = "#0000002c";
      d.lineWidth = 0.08;
      d.beginPath();
      for (let x = 0; x <= WIDE; x += 2) (d.moveTo(x, 0), d.lineTo(x, DEEP));
      for (let y = 1; y <= DEEP; y += 2) (d.moveTo(0, y), d.lineTo(WIDE, y));
      d.stroke();
      const box = ([x, y, wide, deep], color, light) => {
        d.fillStyle = "#04040a80";
        d.fillRect(x + 0.25, y + 0.35, wide, deep);
        d.fillStyle = color;
        d.fillRect(x, y, wide, deep);
        d.fillStyle = light;
        d.fillRect(x, y, wide, 0.14);
      };
      for (const one of THINGS) box(one, "#3b3f48", "#8a909c");
      for (const one of WALLS) box(one, "#15171c", "#5b616d");
      for (const { x, y } of REACTORS) for (const [reach, color] of [[2.6, "#111318"], [2.2, "#4a4e58"], [1.7, "#120a0a"]]) {
        d.fillStyle = color;
        d.beginPath();
        d.arc(x, y, reach, 0, 7);
        d.fill();
      }
      // The stairs, darker the higher they are
      const { x, y, wide, deep } = STAIRS;
      d.fillStyle = "#101216";
      d.fillRect(x - 0.3, y - 0.3, wide + 0.3, deep + 0.6);
      for (let i = 0; i < 8; i++) {
        d.fillStyle = `rgb(${46 + i * 6} ${50 + i * 6} ${58 + i * 6})`;
        d.fillRect(x + (i * wide) / 8, y, wide / 8 - 0.1, deep);
      }
      d.restore();
      path(BOARD);
      d.lineWidth = 0.5;
      d.strokeStyle = "#0d0f13";
      d.stroke();
      return canvas;
    })();
    c.drawImage(plain, -34, -10, 140, 42);
  }

  function drawHull(alpha) {
    c.globalAlpha = alpha;
    const [whole] = sheets;
    if (!whole) drawPlain();
    else for (const one of view.scale > view.wide * 1.5 ? sheets : [whole]) c.drawImage(one.canvas, one.x, one.y, one.canvas.width / one.scale, one.canvas.height / one.scale);
    c.globalAlpha = 1;
  }

  // ---- The doors ----

  const doors = DOORS.map(() => ({ part: 0, nearAt: -Infinity, isOpening: undefined }));
  /** They open for whoever comes near, and for what slides through, and shut half a second after the last one. `all` is everyone and everything on board. */
  function moveDoors(all, now, seconds) {
    DOORS.forEach(({ x, y, half }, i) => {
      const door = doors[i], isNear = all.some((one) => {
        // What lies still close by doesn't keep a door open.
        const reach = one.isSomeone || Math.hypot(one.vx, one.vy) > 1 ? DOOR.opens : 1.5;
        return Math.abs(one.x - x) < reach && Math.abs(one.y - y) < half + reach / 2;
      });
      if (isNear) door.nearAt = now;
      const isOpening = now - door.nearAt < 500;
      if (door.isOpening !== undefined && door.isOpening !== isOpening) play(slide, ...from({ x, y }, DOOR.hears), isOpening);
      // Whoever comes on board finds them as they are.
      if (door.isOpening === undefined) door.part = isOpening ? 1 : 0;
      door.isOpening = isOpening;
      door.part = Math.max(0, Math.min(1, door.part + (isOpening ? seconds / 0.27 : -seconds / 0.4)));
    });
  }

  /** The halves slide into the wall on both sides, and an edge of each still shows. */
  function drawDoors() {
    const { picture, scale: zoom, wide, half: long } = DOOR;
    if (!picture.naturalWidth) return;
    DOORS.forEach(({ x, y, half }, i) => {
      const { part } = doors[i], off = part * part * (3 - 2 * part) * (half - 0.25);
      c.save();
      c.beginPath();
      c.rect(x - 2, y - half, 4, half * 2);
      c.clip();
      for (const side of [-1, 1]) {
        const top = side < 0 ? y - long - off : y + off;
        // Its shadow falls to the lower right, as from the walls
        c.fillStyle = "#04040a90";
        c.fillRect(x - wide / 2 + 0.1, top + 0.25, wide + 0.45, long);
        c.drawImage(picture, 0, side < 0 ? 0 : long * zoom, wide * zoom, long * zoom, x - wide / 2, top, wide, long);
      }
      c.restore();
    });
  }

  // ---- The engines ----

  /** How hot the reactors are, from 0 to 1. */
  let heat = 0.35;
  /** They glow more while the engines push, and breathe slowly: what blinks is urgent. */
  function drawReactors({ px, py, vx, vy }, now, seconds) {
    const wanted = Math.min(1, 0.35 + 0.01 * Math.hypot(vx, vy) + 0.35 * Math.max(Math.abs(px ?? 0), Math.abs(py ?? 0)));
    heat += (wanted - heat) * (1 - Math.exp(-2 * seconds));
    const glow = heat * (isStill() ? 1 : 1 + 0.12 * Math.sin(now / 900));
    c.save();
    c.beginPath();
    c.rect(0, 0, 14, DEEP);
    c.clip();
    c.globalCompositeOperation = "lighter";
    for (const { x, y } of REACTORS) {
      halo(x, y, LIGHT, "#ff4a26", 0.3 * glow);
      halo(x, y, CORE, "#ff8a4a", 0.6 * glow);
    }
    c.restore();
  }

  /** How much each of the engines burns, from 0 to 1. A flame starts at once, but it takes a moment until it is as large as it gets. */
  const burns = { ahead: 0, brakes: 0, left: 0, right: 0 };
  function burn({ px, py, vx, vy }, space, seconds) {
    // `px` is how it is turned, and `py` how it is slowed down. Nothing brakes it out there, so while it only flies on, there is no more than a small light in the engines.
    const speed = Math.hypot(vx, vy);
    const wanted = space.hull === 0 ? {} : { ahead: Math.max(-py, Math.min(1, speed / 4) * 0.06), brakes: py, left: -px, right: px };
    for (const name of Object.keys(burns)) {
      const to = Math.max(0, wanted[name] ?? 0);
      burns[name] += (to - burns[name]) * (1 - Math.exp(-seconds / (name === "ahead" ? (to > burns[name] ? 0.4 : 0.55) : 0.12)));
    }
  }

  function drawFlames(now) {
    view.aboard();
    for (const one of ENGINES) drawPlume(one, Math.PI, burns.ahead, 9, now);
    for (const one of BRAKES) drawPlume(one, 0, burns.brakes, 7, now);
    // The first is aft, and the second at the bow.
    SIDES.forEach((one, i) => {
      drawPlume(one, -Math.PI / 2, i ? burns.right : burns.left, 5, now);
      drawPlume([one[0], DEEP - one[1], one[2]], Math.PI / 2, i ? burns.left : burns.right, 5, now);
    });
  }

  /** The flame of an engine: longer, wider and whiter the more it burns, up to `most` times as long as the engine is wide to one side. It is made of puffs that fly out of it, blue where it is hottest,
   * then white and ember, and of a blue core, which gets bright spots in a row when it burns hard, as with real ones. */
  function drawPlume([x, y, half], way, power, most, now) {
    // Hardly ever on the screen for whoever isn't at the helm
    const reach = half * most * 1.3, [sx, sy] = [view.left + x * view.scale, view.top + y * view.scale];
    if (power < 0.03 || sx + reach * view.scale < 0 || sy + reach * view.scale < 0 || sx - reach * view.scale > view.width || sy - reach * view.scale > view.height) return;
    const time = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : now, own = x * 7.3 + y * 3.1;
    const flicker = 1 + 0.05 * Math.sin(time / 31 + own) + 0.04 * Math.sin(time / 13 + own * 2), long = half * (1.2 + (most - 1.2) * power) * flicker, wide = half * (0.75 + 0.45 * power);
    /** A soft spot of light along the flame, `far` from the engine. */
    const spot = (color, far, off, long, wide, strong) => {
      c.globalAlpha = Math.min(1, strong);
      c.drawImage(glows[color], far - long, off - wide, long * 2, wide * 2);
    };
    c.save();
    c.translate(x, y);
    c.rotate(way);
    c.globalCompositeOperation = "lighter";
    // Its light on everything around
    spot("ember", long * 0.3, 0, long * 0.95, wide * 2.6, 0.12 + 0.2 * power);
    for (let i = 0; i < PUFFS; i++) {
      // Each flies out again and again, a little to another side each time.
      const turn = time / (420 - 160 * power) + i / PUFFS + ((i * 0.618) % 1) * 0.05, part = turn % 1, dice = Math.sin(Math.floor(turn) * 12.9 + i * 78.2 + own) * 43758.5, side = (dice - Math.floor(dice)) * 2 - 1;
      // It gets wider as it leaves, and then runs out into a point.
      const body = wide * (0.75 + 0.9 * part) * (1 - part ** 3), color = part < 0.25 ? "white" : part < 0.6 ? "yellow" : "ember";
      spot(color, part * long, side * body * 0.5, long * 0.13 + half * 0.35, body * 0.72, (1 - part) ** 1.1 * (0.32 + 0.3 * power));
    }
    // The core lies over the fire, or everything there would only be white.
    c.globalCompositeOperation = "source-over";
    const core = long * (0.18 + 0.12 * power);
    spot("blue", core * 0.7, 0, core * 1.1, wide * 0.56, 0.45 + 0.35 * power);
    spot("blue", core * 0.6, 0, core, wide * 0.42, 0.6 + 0.4 * power);
    spot("pale", core * 0.15, 0, core * 0.55, wide * 0.26, 0.9);
    for (let i = 1; i < 4; i++) spot("pale", core * (0.15 + i * 0.42), 0, half * 0.55, wide * (0.3 - 0.05 * i), (power - 0.4) * (1.5 - 0.3 * i));
    c.restore();
  }

  // ---- What else is on it ----

  /** The wheel in the bow, which leans where the ship is pushed. */
  function drawWheel(isOn, ship) {
    const x = WHEEL.x + (ship?.px ?? 0) * 0.2, y = WHEEL.y + (ship?.py ?? 0) * 0.35;
    c.lineWidth = 0.28;
    // In steel, because bone is for what one can use, and that is the place to stand.
    c.strokeStyle = isOn ? "#7b7e86" : "#4b4f5b";
    c.beginPath();
    c.arc(x, y, 0.75, 0, 7);
    c.stroke();
  }

  /** What is at the foot of the stairs: where they lead, and an arrow that way. */
  function drawWay() {
    c.font = "1.3px Anton, sans-serif";
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillStyle = "#d8d0c2";
    c.fillText("CANNON", 50.7, 11);
    c.strokeStyle = "#d8d0c2";
    c.lineWidth = 0.18;
    c.beginPath();
    for (const x of [49.4, 49.95]) for (const [dx, dy] of [[0.4, -0.5], [0, 0], [0.4, 0.5]]) c[dy < 0 ? "moveTo" : "lineTo"](x + dx, 11 + dy);
    c.stroke();
  }

  /** The room upstairs, `loft` of it up to 1. The deck below gets dark meanwhile. */
  function drawLoft(loft) {
    const { picture, scale: zoom, x, y } = LOFT;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 0.66 * loft;
    c.fillStyle = "#050507";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.restore();
    c.globalAlpha = loft;
    c.imageSmoothingQuality = "high";
    if (picture.naturalWidth) c.drawImage(picture, x, y, picture.naturalWidth / zoom, picture.naturalHeight / zoom);
    c.globalAlpha = 1;
  }

  /** When the hatch last opened, and where on the shields something was stopped. */
  let hatchAt = -Infinity, strikes = [];
  /** The hatch in the hull, for as long as it is open: black, with the cold at its edge. */
  function drawHatch(now) {
    const part = (now - hatchAt) / HATCH.long;
    if (part > 1) return;
    const { x0, x1 } = HATCH, half = ((x1 - x0) / 2) * Math.min(1, part * 6, (1 - part) * 5), mid = (x0 + x1) / 2;
    c.fillStyle = "#000";
    c.fillRect(mid - half, -1, half * 2, 1);
    c.fillStyle = "#bfe9ff70";
    c.fillRect(mid - half, -0.08, half * 2, 0.16);
  }
  function openHatch(now) {
    hatchAt = now;
    play(slide, ...from({ x: 21.5, y: 0 }, 60), true);
  }
  /** What has just come through the hatch slides in from there: how much of it one sees, and how far it still is from its place. */
  const arriving = ({ y }, now) => {
    const part = now - hatchAt < HATCH.long ? Math.min(1, Math.max(0, (now - hatchAt - 250) / 800)) : 1;
    return { part, off: -((1 - part) ** 2) * (y + 2.2) };
  };

  /** The shields: a thin warm line around the ship for each shell that they stop, and one that grows while they charge for the next. Where something hits them, they light up. */
  function drawShield({ up, shield, charge }, now) {
    const line = (grow, from, to, color, thick) => {
      c.strokeStyle = color;
      c.lineWidth = Math.max(thick, 1.2 / view.scale);
      c.beginPath();
      // Small steps, as the corners are where it bends most.
      const steps = Math.ceil((to - from) * 30);
      for (let i = 0; i <= steps; i++) {
        const way = from + ((to - from) * i) / steps, x = Math.cos(way), y = Math.sin(way), far = (x ** 4 + y ** 4) ** -0.25;
        c.lineTo(SHIELD.x + x * far * (SHIELD.long + grow), DEEP / 2 + y * far * (SHIELD.wide + grow));
      }
      c.stroke();
    };
    for (let i = 0; i < up; i++) line(i * 1.1, 0, Math.PI * 2, "#ff8a3c70", 0.18);
    if (shield > up && charge > 0) line(up * 1.1, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2, "#ff8a3c30", 0.14);
    strikes = strikes.filter((one) => now - one.at < 700);
    for (const { way, at } of strikes) {
      const part = (now - at) / 700, wide = 0.05 + 0.22 * part;
      c.globalAlpha = 1 - part;
      line(0, way - wide, way + wide, "#ffe2b8", 1.1 * (1 - part) + 0.2);
      c.globalAlpha = 1;
    }
  }
  const strike = ({ x, y }, now) => strikes.push({ way: Math.atan2((y - DEEP / 2) / SHIELD.wide, (x - SHIELD.x) / SHIELD.long), at: now });

  return { resize, onload, drawHull, moveDoors, drawDoors, drawReactors, burn, burns, drawFlames, drawWheel, drawWay, drawLoft, drawHatch, openHatch, arriving, drawShield, strike, get heat() { return heat; } };
}
