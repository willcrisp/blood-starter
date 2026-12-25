// The ship, everyone in it, and the fight. What moves and how is in `live/space.blood`, and the fight in `live/battle.blood`. This file reads the keys and draws.

import { drawBlast, gapTo, paintBlast, VIOLET } from "./blast.js";
import { damage } from "./damage.js";
import { el } from "./kit.js";
import { ending, prepare } from "./ending.js";
import { fires, glows } from "./fire.js";
import { COLORS } from "./lobby.js";
import { mission, SLOW, verdict } from "./mission.js";
import { bolt, boom, built, burst, charged, door as slide, drop, dry, echo, held as stopped, hit, keep, play, power, rail, shell, shot, step, take } from "./sound.js";
import { springs, spread } from "./spring.js";
import { BELT as ROCKS, starMap } from "./starmap.js";
import { swarm } from "./swarm.js";
import { threat } from "./threat.js";
import { SIGNS, thumbs, WORDS } from "./use.js";
import { BARS, MAKES, valuesOf, workshop } from "./workshop.js";

// The same as in live/space.blood and live/battle.blood.
const WIDE = 150, DEEP = 22, REACH = 0.9, BOW = 8, CELL = 65_000, CELL_REACH = 0.7, CAN = 65_100, CAN_REACH = 0.5, CRATE = 65_200, CRATE_REACH = 0.8, ARM = 0.5, SHIP = 64_000, FOE = 64_001;
const HULL = 20, BARREL = 4, PATCH_REACH = 2.2, SPRAY_REACH = 5, WAYS = 120, THIN = 0.25;
const isCell = ({ id }) => id >= CELL && id < CAN, isCan = ({ id }) => id >= CAN && id < CRATE, isCrate = ({ id }) => id >= CRATE, reachOf = (it) => (isCrate(it) ? CRATE_REACH : isCan(it) ? CAN_REACH : CELL_REACH);
/** The rooms, in the order of `air`: from where to where, and which of the `SOCKETS` gives them light. The hall, the supplies and the airlock always have some. */
const ROOMS = [[24.5, 7, 118.5, 15], [0, 0, 24.5, 22, 2], [118.5, 0, 150, 22, 3], [24.5, 0, 55.5, 7, 0], [55.5, 0, 76.5, 7, 0], [84.5, 0, 96.5, 7], [96.5, 0, 118.5, 7, 0], [24.5, 15, 55.5, 22, 1], [55.5, 15, 79.5, 22, 1], [79.5, 15, 100.5, 22, 4], [100.5, 15, 118.5, 22, 1], [76.5, 0, 84.5, 7]];
/** How far one hears someone else's steps, what hands do, the guns, holes and fires, and the blast of the star, in units. */
const HEARS = { step: 16, hands: 22, gun: 60, charge: 30, engine: 22, trouble: 16, blast: 300 };
/** Our guns: what each turns around, and where to stand. The first three are on the upper side, and point up. */
const GUNS = [[40, -1.5, 40, 3], [71, -1.5, 71, 3], [107, -1.5, 107, 3], [40, 23.5, 40, 19], [69, 23.5, 69, 19], [109, 23.5, 109, 19]].map(([x, y, sx, sy]) => ({ x, y, isUpper: y < 0, stand: { x: sx, y: sy } }));
/** The main cannon, in the room above the hall, and the stairs up to it: `CANNON` and `STAIRS` in live/cannon.blood. `barrel` is how far its shots leave from its middle, and `halfway` is where one comes to the other floor. */
const CANNON = { x: 66, y: 11, stand: { x: 66, y: 11 }, barrel: 9 }, STAIRS = { x: 70.5, y: 7.5, wide: 6.5, deep: 2.1, halfway: 73.75 };
/** How many shots it has, and what we send to load before they are gone, `CANNON_SHOTS` and `RELOAD` there. */
const SHOTS = 3, RELOAD = 1, canReload = ({ shots }) => shots > 0 && shots < SHOTS;
const isOnStairs = ({ id, x, y }) => id < SHIP && x > STAIRS.x && x < STAIRS.x + STAIRS.wide && y > STAIRS.y && y < STAIRS.y + STAIRS.deep;
/** What everyone sees at the end: the whole ship, and more of what is ahead. Whoever steers sees much more than that, see `helmView`. The crew sees so much around them, `[wide, deep]`, and the camera goes along. */
const BOTH = { left: -74, right: 214, top: -74, bottom: 92 }, AROUND = [44, 36], DECK = { left: -8, right: 158, top: -7, bottom: 29 };
/** Whoever shoots sees far, but only what the gun points at: so many radians to each side. */
const sightOf = ({ x, y, isUpper, barrel }) => (barrel ? { left: x - 88, right: x + 88, top: y - 76, bottom: y + 76 } : { left: x - 56, right: x + 56, top: isUpper ? -74 : DEEP - 4, bottom: isUpper ? 4 : DEEP + 74 }), ARC = 0.39, CANNON_ARC = 0.48;
/** Where to stand for the star map, and its desk, which is in the picture. */
const NAVIGATOR = { x: 87, y: 18.6 }, CONSOLE = { x: 87, y: 21.2 };
/** The three reaches are `NEAR`, `GATE_REACH` and `SEEN` in live/mission.blood. */
const NEAR = 45, GATE_REACH = 90, SEEN = 400, CORES = 3, NOWHERE = 255;
/** The Gate is the last of the places. Its three sockets are this far from its middle, the first one at the top. It wakes up as soon as there is a core for each of them on board. */
const gateOf = ({ places }) => places.at(-1), isAwaited = ({ cores }) => cores >= CORES;
const GATE_SOCKETS = [0, 1, 2].map((k) => -Math.PI / 2 + (k * Math.PI * 2) / CORES), GATE_RING = 60;
const SEAT = { x: 143, y: 11 }, WHEEL = { x: 145.5, y: 11 }, SEAT_REACH = 2.6, SEATED = 0.4;
/** The reactor in the engine room, `REACTOR` in live/space.blood, and how far its light goes. The rest of it is in the picture. */
const REACTOR = { x: 5.8, y: 11, core: 1.8, light: 7 };
const SOCKETS = [{ x: 59, y: 2.5, name: "Guns", at: [63.6, 2.5] }, { x: 59, y: 19.5, name: "Guns", at: [63.6, 19.5] }, { x: 16.2, y: 11, name: "Air", at: [20.6, 11] }, { x: 124, y: 17, name: "Helm", at: [128.8, 17] }, { x: 97, y: 19.5, name: "Map", at: [93.2, 19.5] }, { x: 52.5, y: 3.5, name: "Shields", at: [48.4, 3.5] }];
/** The workshop: where to stand, its desk, and the belt that takes crates into the ship, up to where the machine hides them. `HATCH` is the outer door of the airlock, in the hull. */
const BENCH = { x: 49, y: 19 }, DESK = { x: 49, y: 21.2 }, BELT = { x: 50.8, y: 17, wide: 4.2, deep: 2.2, hidden: 53.9 }, HATCH = { x0: 78.1, x1: 82.9, long: 1600 };
/** The shields, `SHIELD_LONG` and `SHIELD_WIDE` in live/battle.blood. */
const SHIELD = { x: 80, long: 130, wide: 24 };
/** At least so many pixels for one unit. On a phone that is more than the screen, and the camera goes along, but whoever
 * steers or shoots sees everything that is theirs to see. */
const LEAST = 14;
/** The same for whoever steers: the ship is still 100 pixels long. */
const SMALLEST = 0.7;
/** The people are small mechs, seen from above, that look to the right: `art/mech` makes them. For each color there is a sheet of bodies and one of legs, with 8 pictures in
 * a row, each `cell` pixels wide. So many pixels are a unit, which makes the shoulders as wide as the disc that bumps into things. `stride` is how far one gets with two steps, in units.
 * For each move: the first picture, and how many there are. */
const MECH = {
  cell: 320, scale: 92, stride: 2.5,
  body: { idle: [0, 1], run: [1, 12], carry: [13, 12], hold: [25, 1], work: [26, 12], down: [38, 1] },
  legs: { idle: [0, 1], run: [1, 12], work: [13, 1], down: [14, 1] },
};
const load = (src) => Object.assign(new Image(), { src });
/** The turret from outside, pointing right, and the room in it, without its roof: so many pixels for a unit, and where its corner is. */
const TURRET = { picture: load("gun-cannon.webp"), scale: 60 }, LOFT = { picture: load("loft.webp"), scale: 40, x: 59, y: 4 };
/** The places, by their `kind`, from straight above and without any light in them: `art/places` makes them. So many of their pixels are a unit. `YARD_ARMS` is where the arms of the yard are, and at which angle. */
const pictures = Object.fromEntries(["gate", "gate-light", "yard", "yard-light", "yard-arm", "yard-arm-light", "station", "wreck", "raider", "rocks", "barge"].map((name) => [name, load(`place-${name}.webp`)]));
const PLACE_SCALE = 16, YARD_ARMS = [[-11, -19.2, 1.2], [12, -19.2, 1.9], [-3, 19.2, -1.9], [17, 19.2, -1.75]];
/** What sleeps among the rocks: how it is drawn there, and where from the middle of the place, as in `home_of` in `live/battle.blood`. */
const SLEEPER = { picture: load("maw-asleep.webp"), scale: 30.367, origin: [675.9, 485.1], x: 28, y: 15 };
/** The stones of the belt around the rocks, as pictures from `art/npcs`: each as it is, and a small one for those that are far away. */
const STONES = [1, 2, 3].map((k) => ({ picture: load(`stone-${k}.webp`), small: null }));
/** The sheets, `[legs, body]`, of the colors that were needed so far. */
const mechs = new Map();
/** The ship from straight above, without its roof: `art/cruiser.js` makes it. The whole of it, and then the deck in three pieces, which are sharper. For each: so many pixels
 * for a unit, and the place of its corner on the deck. */
const PICTURES = [["ship.webp", 13, -52, -20], ["deck-0.webp", 40, -4, -8], ["deck-1.webp", 40, 49, -8], ["deck-2.webp", 40, 102, -8]].map(([src, scale, x, y]) => ({ picture: load(src), scale, x, y }));
/** The Gatling cannon, pointing right: `art/gun` makes it. The turret, the barrels, and how they glow, which has 8 pictures in a row that are a sixth of a turn together. */
const GUN = { wide: 672, deep: 304, scale: 80, pictures: ["base", "barrels", "hot"].map((part) => load(`gun-${part}.webp`)) };
/** The other makes of guns, by their number in `MAKES`, just as large. */
const OTHERS = [null, "rail", "lightning", "flame"].map((name) => name && load(`gun-${name}.webp`)), RAIL = 1, LIGHTNING = 2, FLAMES = 3;
/** The sliding doors to the engine room and to the helm: the middle of each, and how far it goes to both sides. They open by themselves and stop nobody, so only the page knows of them. The picture has
 * both halves, shut, with 80 pixels for a unit. `opens` is how near somebody has to be, and `hears` how far one hears it. */
const DOORS = [{ x: 11.5, y: 11, half: 3.5 }, { x: 118.5, y: 11, half: 3 }], DOOR = { picture: load("door.webp"), scale: 80, wide: 1, half: 3.5, opens: 5, hears: 30 };
const CRATE_PICTURE = { picture: load("crate.webp"), wide: 2 };
const CAN_PICTURE = { picture: load("extinguisher.webp"), wide: 2 };
/** The rack for extinguishers in the supplies: the middle of each of its places, which are painted full in the picture of the deck, and how large they are. */
const RACK = { places: [0, 1, 2, 3, 4, 5].map((k) => 86.75 + k * 1.5), wide: 1.3, from: 0.1, to: 1.26 };
/** Where foam gets from the hall to another room, `[from, to]` along the ship: through the doors above, and those below. */
const DOORWAYS = [[29, 46, 60, 77, 88, 99, 110], [29, 46, 60, 73, 87, 102, 111]].map((all) => all.map((x) => [x, x + 5]));
/** Foam: how fast it flies, how long, how long it lies on the floor, in seconds, and how much of it there is at most. */
const FOAM = { speed: 17, flies: 0.33, lies: 6, most: 700, each: 0.011 };
/** Those who come for us, from straight above, with the front to the right: so many pixels for a unit, the pixel that they turn around, and how far they reach to the side. `eye` and `heat` are places
 * that glow, `[x, y, reach]`. `sinks` is how far from our hull it begins to go down, to get under us, and where it is all the way down. They are as large as `build_of` in live/battle.blood says, and `sinks` is from `depth` there. */
const FOES = {
  raider: { parts: { all: ["raider", 894.7, 392.8] }, scale: 23.667, deep: 16, sinks: [41, 22.5], heat: [-23.97, -10.78, 4.84] },
  station: { parts: { all: ["sentinel", 616.9, 644] }, scale: 27.41, deep: 24, sinks: [46, 25], heat: [-9.42, 0, 4.26] },
  rocks: { parts: { all: ["maw", 672.7, 509.6] }, scale: 30.392, deep: 17, sinks: [38, 21], heat: [0, 0, 3.11] },
  wreck: { parts: { all: ["tick", 195.1, 214], fed: ["tick-fed", 195.1, 214] }, scale: 57.931, deep: 13, sinks: [18, 11] },
  gate: { parts: { head: ["leviathan-head", 338.4, 283], body0: ["leviathan-body0", 254.4, 327], body1: ["leviathan-body1", 162, 327], body2: ["leviathan-body2", 252.3, 327], body3: ["leviathan-body3", 249.9, 327], tail: ["leviathan-tail", 754, 247] }, scale: 15.63, deep: 20, sinks: [16, 6] },
};
/** How far below us something is that wants to get under the ship, from 0 to 1, as `depth` in live/battle.blood says. The two numbers are the ends of the hull. */
const depthOf = ({ sinks: [up, down] }, x, y) => Math.max(0, Math.min(1, (up - Math.hypot(Math.max(-50 - x, x - 210, 0), Math.max(-y, y - DEEP, 0))) / (up - down)));
/** Whether a place is inside of our hull, `is_in_hull` in live/battle.blood, and where one of their shells will hit that, `[x, y, seconds]`, or null if it flies past. */
const isInHull = (x, y) => x >= -50 && x <= 210 && Math.abs(y - DEEP / 2) < (x < WIDE ? 12.5 : 12.5 - (8.5 * (x - WIDE)) / 60);
function landingOf({ x, y, vx, vy, left }) {
  for (let t = 0; t <= left; t += 0.02) if (isInHull(x + vx * t, y + vy * t)) return [x + vx * t, y + vy * t, t];
  return null;
}
/** All the way down, it looks so large, and so much of it is lost in the dark. */
const SUNK = { size: 0.5, dark: 0.78 };
/** The leviathan from its tail to its head: which part, how far behind the head it follows, and how large it is. */
const SPINE = [["tail", 141.7, 0.775], ["body0", 127.6, 0.8], ["body3", 113.5, 0.825], ["body0", 99.4, 0.85], ["body3", 85.3, 0.875], ["body0", 71.3, 0.9], ["body3", 57.2, 0.925], ["body2", 43.1, 0.95], ["body1", 29, 0.975], ["body0", 15, 1], ["head", 0, 1]];
/** How many ticks there are when nobody has shot at them yet, and how many rounds each one takes. */
const TICKS = 13, TICK_HULL = 5;
/** The picture of a part, from when it is first needed. */
const pictureOf = (part) => (part[3] ??= load(`foe-${part[0]}.webp`));
/** The same in the color of the dark, to lay over it when it is below us. It is only a shape, so it can be small. */
function shadeOf(part) {
  if (part[4]) return part[4];
  const picture = pictureOf(part), shade = shrink(picture, 0.25), d = shade.getContext("2d");
  d.setTransform(1, 0, 0, 1, 0, 0);
  d.globalCompositeOperation = "source-in";
  d.fillStyle = "#07080d";
  d.fillRect(0, 0, shade.width, shade.height);
  return (part[4] = shade);
}
/** Where flames come out, `[x, y, half their width]`: from the engines, from the tips of the bow to brake, and from the upper side of the hull. The lower side is the same. */
const ENGINES = [[-46.7, -4, 2.2], [-43.8, 5.17, 2.4], [-43.8, 11, 2.4], [-43.8, 16.83, 2.4], [-46.7, 26, 2.2]], BRAKES = [[206, 7.6, 0.7], [206, 14.4, 0.7]], SIDES = [[-12, -3, 0.9], [138, -3, 0.9]];
const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
/** How many moments the wreck burns before the ending covers it. */
const ENDING = 25;
/** How long E still waits for a cell to come near, in milliseconds. */
const WAIT = 300;

/** How many puffs a flame of an engine has at a time. */
const PUFFS = 26;

export function hold(main, room, { leave }) {
  const canvas = el("canvas", { tabIndex: 0, ariaLabel: "The ship. Run with WASD or the arrow keys, and press E to use what is near: once to begin, and once more to stop. With a fire extinguisher, the left mouse button sprays." });
  // Only what no sign on the floor can say, and only until it was done once.
  const hints = { run: "Run with WASD", steer: "W and S for speed, A and D to turn, E to leave", map: "A and D go from place to place, E to leave", gun: "Hold left click to shoot, until it is too hot", cannon: "Click for one shot, hold for all three, R to reload", fire: "Fire! Get an extinguisher from the supplies", spray: "Hold left click to spray foam, E to put it down", rail: "Hold to charge, let go to shoot", build: "WASD to choose, Enter to build, E to leave", loot: "Crates in the airlock. Bring them to the workshop" };
  const toDo = new Set([...Object.keys(hints), "drop"]);
  const hint = el("p", { class: "hint gone" });
  main.append(canvas, el("button", { class: "leave", title: "The others play on, and you can come back", onclick: leave }, "Exit"), hint);
  /** How it ended, once it has. The pictures have to be here by then. */
  let end = null;
  prepare();
  paintBlast();
  const goal = mission(main, room), danger = threat(main);
  canvas.focus({ preventScroll: true });
  const c = canvas.getContext("2d"), pests = swarm(c), blaze = fires(c), harm = damage(c);
  const map = starMap(c, { pictures, drawPanel, say, degrees: (angle) => degrees(angle), three: (n) => three(n) });

  // ---- Pushing ----

  // E uses whatever is near (`offer`), and pressed again, it stops. Nobody has to hold it down. On a touch screen, there is a stick, and one button that does the same.
  // `job` is what we are at, until it is done or we leave. What E took stays in our hands (`isGripped`) until E lets go or it is lost: `gripAt` is when we last had it. Left click grabs while it is down.
  const held = new Set();
  let aim = null, mouse = null, myGun = null, isNavigator = false, isBuilder = false, me = null, isClicked = false, isGripped = false, gripAt = 0;
  // With an extinguisher in our hands (`can`), left click sprays to where the mouse is (`pointer`). On a phone, it is the button, and foam goes to the nearest fire, or else to where we ran last (`facing`).
  let can = null, isSpraying = false, pointer = null, facing = 0;
  let job = null, offer = null, takenFrom = null;
  function use(kind) {
    if (kind === "take" || kind === "drop") {
      [isGripped, gripAt] = [kind === "take", performance.now()];
      // The socket that it comes out of must not get it back at once.
      takenFrom = SOCKETS.find((socket) => offer && Math.hypot(offer.at.x - socket.x, offer.at.y - socket.y) < 0.9) ?? null;
    } else if (kind === "spray") isSpraying = true;
    else if (kind !== "power" && !job) job = { kind, at: performance.now() };
  }
  const thumb = thumbs(main, {
    onuse(kind) {
      isTrigger = kind === "shoot";
      if (isTrigger) shoot();
      if (isBuilder && kind === "build") bench.build();
      else use(kind);
    },
    onleave: () => (job || !can ? (job = null) : use("drop")),
    onreload: reload,
  });
  /** At the cannon, each press is one shot, however short it is, and also when the last one was only just now: it shoots until so many are left. `isTrigger` is whether the button of a phone was pressed as the trigger, and not to get there. */
  let shootTo = null, isTrigger = false;
  function shoot() {
    const shots = room.space?.cannon.shots ?? 0;
    if (myGun === CANNON && shots) shootTo = Math.max(0, Math.min(shootTo ?? shots, shots) - 1);
  }
  function reload() {
    if (myGun !== CANNON) return;
    shootTo = null;
    [wish, wishedAt] = [RELOAD, performance.now()];
  }
  /** Whether a key walks away from where we are, because nothing there needs it: from the wall that a gun or the star map is at, and up or down from the cannon. */
  const isAway = (down) => down !== 0 && (isNavigator ? down < 0 : myGun === CANNON || (myGun && down > 0 === myGun.isUpper));
  /** What we just chose in the workshop. It is said for a moment, so that it can't get lost between two. */
  let wish = 0, wishedAt = 0, wasPushed = [0, 0];
  const bench = workshop(main, (pick) => ([wish, wishedAt] = [pick, performance.now()]));
  /** Where whoever is at the cannon wants it to point, which takes it a while. */
  let cannonWay = null;
  function push() {
    let x = 0, y = 0;
    for (const code of held) {
      x += KEYS[code][0];
      y += KEYS[code][1];
    }
    // At the helm, the bow is on the right of the screen, and goes where the thumb goes: up and down turn the ship, right is faster and left is slower.
    if (thumb.isTouch && !held.size) [x, y] = lastPost === "steer" ? [thumb.y, -thumb.x] : [thumb.x, thumb.y];
    // At the star map one stands still, and the keys go from place to place.
    if (isNavigator) x = y = 0;
    else if (isBuilder) {
      // With the stick, one step each time that it is pushed.
      const isAside = Math.abs(thumb.x) > Math.abs(thumb.y), far = isAside ? thumb.x : thumb.y, to = Math.abs(far) > 0.6 ? [isAside ? Math.sign(far) : 0, isAside ? 0 : Math.sign(far)] : [0, 0];
      if (thumb.isTouch && String(to) !== String(wasPushed)) bench.move(...to);
      wasPushed = to;
      x = y = 0;
    }
    else if (myGun === CANNON) {
      // All the way around, on the shorter side, to where the mouse is or the stick points.
      cannonWay = held.size ? null : thumb.isTouch ? (thumb.x || thumb.y ? Math.atan2(thumb.y, thumb.x) : null) : mouse ? Math.atan2((mouse[1] - top) / scale - CANNON.y, (mouse[0] - left) / scale - CANNON.x) : null;
      if (!held.size) x = cannonWay === null || !room.space ? 0 : turn(0, cannonWay - room.space.cannon.aim, 1) / 0.05;
      y = 0;
    } else if (!held.size && myGun && mouse && !thumb.isTouch && room.space) {
      // The gun turns to where the mouse is. With the mouse over the ship, it lies flat along the hull, on that side.
      const [a, b] = [(mouse[0] - left) / scale - myGun.x, (mouse[1] - top) / scale - myGun.y], side = myGun.isUpper ? 1 : -1;
      x = (side * (Math.atan2(-side * Math.max(0, -side * b), a) - room.space.guns[GUNS.indexOf(myGun)].aim)) / 0.12;
    }
    if (x || y) facing = Math.atan2(y, x);
    if (thumb.isTouch && !thumb.isDown) isSpraying = false;
    if (myGun !== CANNON || !(room.space?.cannon.shots > shootTo)) shootTo = null;
    room.push(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)), isClicked || isGripped || shootTo !== null || Boolean(myGun && job && thumb.isDown && (isTrigger || myGun !== CANNON)), job !== null, isSpraying && can && !job ? sprayWay() : performance.now() - wishedAt < 300 ? wish : 0);
  }
  /** Which way we spray, as `pick` in live/space.blood says it. */
  function sprayWay() {
    let way = facing;
    if (!thumb.isTouch && pointer) way = Math.atan2((pointer[1] - top) / scale - me.y, (pointer[0] - left) / scale - me.x);
    else {
      const far = (fire) => Math.hypot(fire.x - me.x, fire.y - me.y), fire = room.space.fires.filter((fire) => far(fire) < SPRAY_REACH && isOpen(me, fire)).sort((a, b) => far(a) - far(b))[0];
      if (fire) way = Math.atan2(fire.y - me.y, fire.x - me.x);
    }
    return (((Math.round((way / (Math.PI * 2)) * WAYS) % WAYS) + WAYS) % WAYS) + 1;
  }
  const listeners = new AbortController(), listen = (target, type, listener) => target.addEventListener(type, listener, { signal: listeners.signal });
  listen(window, "keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code in KEYS || event.code === "KeyE") thumb.isTouch = false;
    if (event.code in KEYS) {
      held.add(event.code);
      if (!event.repeat && isAway(KEYS[event.code][1])) job = null;
      else if (isNavigator && !event.repeat) map.turn(KEYS[event.code][0] + KEYS[event.code][1]);
      if (isBuilder && !event.repeat) bench.move(...KEYS[event.code]);
      // Until it moves again.
      mouse = null;
    }
    else if (isBuilder && event.code === "Enter") event.repeat || bench.build();
    else if (isBuilder && event.code === "Escape") job = null;
    else if (event.code === "KeyE") {
      if (event.repeat) return;
      if (job) job = null;
      // With nothing there yet, hands still wait a moment for a cell.
      else use(offer?.kind ?? "take");
    }
    else if (event.code === "KeyR" && myGun === CANNON) reload();
    // Space does nothing, and must not press a button of the page either.
    else if (event.code !== "Space") return;
    event.preventDefault();
  });
  listen(window, "keyup", (event) => held.delete(event.code));
  // Keys that go up while another window has them are never heard of.
  listen(window, "blur", () => {
    held.clear();
    isClicked = thumb.isDown = isSpraying = false;
    aim = null;
    thumb.release();
  });
  const point = (event) => (aim = [event.offsetX, event.offsetY]);
  /** A second mouse button comes as a move, so every event says anew whether the left one is down. */
  function click({ buttons }) {
    const isDown = (buttons & 1) === 1;
    // What E took stays in our hands while we spray with it.
    if (isDown && !isClicked && isGripped && can) {
      if (!isSpraying && job?.kind === "patch") job = null;
      isSpraying = true;
      return;
    }
    if (isSpraying) {
      if (!isDown) isSpraying = false;
      return;
    }
    // Letting go of the button lets go of the cell, whatever E did before.
    if (isDown && !isClicked) {
      isGripped = false;
      shoot();
    }
    isClicked = isDown;
  }
  listen(canvas, "contextmenu", (event) => event.preventDefault());
  listen(canvas, "pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    thumb.isTouch = event.pointerType !== "mouse";
    if (!thumb.isTouch) {
      pointer = [event.offsetX, event.offsetY];
      return click(event);
    }
    // On the star map, a finger points at places.
    if (isNavigator) point(event);
    else thumb.press(event);
  });
  listen(canvas, "pointermove", (event) => {
    if (event.pointerType === "mouse") {
      click(event);
      mouse = pointer = [event.offsetX, event.offsetY];
    } else if (aim) point(event);
    else thumb.move(event);
  });
  for (const type of ["pointerup", "pointercancel"]) listen(canvas, type, (event) => {
    if (event.pointerType === "mouse") return click(event);
    aim = null;
    thumb.release(event);
  });

  // ---- Drawing ----

  const shapes = Object.fromEntries(Object.entries(SIGNS).map(([kind, lines]) => [kind, new Path2D(lines)]));
  /** Which post we were at in the last frame, and whether we had something in our hands. */
  let lastPost = null, lastHeld = 0;
  /** For each person, which way their legs and their body are turned, and how far they ran, so that their feet go with the floor. */
  const gaits = new Map();
  let wide = 1, narrow = 0, width = 0, height = 0, base = 1, scale = 1, left = 0, top = 0, last = 0, frame = 0, isPlaced = false, isResized = true, sheets = [], small = new Map();
  const sizes = new ResizeObserver(() => (isResized = true));
  sizes.observe(main);
  for (const { picture } of PICTURES) picture.decode().then(() => (isResized = true), () => {});
  /** At the helm the ship is in the middle, and there is more around it the faster it flies. On a phone, it doesn't get smaller than one can see. */
  const helmScale = (ship) => Math.min(wide, Math.max(SMALLEST, wide / spread(ship)));
  const helmView = () => ({ left: WIDE / 2 - width / scale / 2, right: WIDE / 2 + width / scale / 2, top: DEEP / 2 - height / scale / 2, bottom: DEEP / 2 + height / scale / 2 });
  /** The springs of that camera, how much of them counts, and how far the ship leans now, which everything on the screen does with it. */
  const camera = springs();
  let steers = 0, lean = 0;
  /** How far the stars went by, in pixels of the screen. Counted up, because all of them would race past if the way from where the run began got larger with the zoom. */
  let sky = null;
  const fit = (view) => Math.min(width / (view.right - view.left), height / (view.bottom - view.top));
  // Only just before a frame is drawn, because a canvas is empty after it gets a new size.
  function resize() {
    isResized = false;
    [width, height] = [main.clientWidth, main.clientHeight];
    [canvas.width, canvas.height] = [width, height].map((pixels) => Math.round(pixels * devicePixelRatio));
    wide = fit(BOTH);
    base = scale = Math.max(Math.min(width / AROUND[0], height / AROUND[1]), LEAST);
    // The whole ship for the wide view, and everything for the near one.
    sheets = PICTURES.filter(({ picture }) => picture.naturalWidth).map((one, i) => drawSheet(one, (i ? base : Math.min(base, one.scale)) * devicePixelRatio));
    small.clear();
    isPlaced = false;
  }

  /** Where our ship's corner is on the screen: so that everything fits, and else so that we are in the middle, but not further than the edge. */
  const place = (size, from, to, at) => ((to - from) * scale <= size + 1 ? (size - (to - from) * scale) / 2 - from * scale : Math.min(-from * scale, Math.max(size - to * scale, size / 2 - at * scale)));

  /** What we saw last, to know when something was hit, when the last blast of a wreck was, and when each bit of our hull was lost. */
  let seen = null, wreckAt = 0;
  const lostAt = Array(HULL).fill(-Infinity);
  /** When the hatch of the airlock last opened, when the belt last took a crate in, and where on the shields something was stopped. */
  let hatchAt = -Infinity, beltAt = -Infinity, strikes = [];
  function notice(space, foe, now) {
    if (seen && space.hull < seen.hull) {
      // Their shells go off on the hull. For a mine, it is where the new hole is.
      const at = seen.shells.filter((one) => !one.ours && !space.shells.some(({ id }) => id === one.id)).map(landingOf).filter(Boolean), hole = space.holes.length > seen.holes.length ? space.holes.at(-1) : null;
      const spots = at.length ? at.map(([x, y]) => ({ x, y })) : hole ? [{ x: hole.x, y: hole.y < DEEP / 2 ? -1.5 : DEEP + 1.5 }] : [];
      // What burns and breaks flies off, away from the ship, and the ship gets a knock the other way.
      const way = (spots[0] ?? { y: 0 }).y < DEEP / 2 ? -Math.PI / 2 : Math.PI / 2;
      for (const { x, y } of spots) harm.blast({ x, y, at: now, size: 6, way, isHull: true });
      if (hole) harm.blast({ x: hole.x, y: hole.y, at: now + 40, size: 2.9, way: -way });
      harm.knock(-way, 1, now);
      for (let i = space.hull; i < seen.hull; i++) lostAt[i] = now;
      play(hit, 0.7, spots.length ? from(spots[0], 60)[1] : 0);
    } else if (seen && space.holes.length > seen.holes.length) {
      // A tick has bitten through: a hole, but no blow
      const hole = space.holes.at(-1), [loud, side] = from(hole, 60);
      harm.blast({ x: hole.x, y: hole.y, at: now, size: 2.4 });
      play(hit, 0.35 * loud, side);
    }
    // Small ones that are gone
    for (const one of seen?.swarm ?? []) if (space.nest === seen.nest || !space.swarm.length) if (!space.swarm.some(({ id }) => id === one.id) && Math.abs(one.x - WIDE / 2) < 200) harm.blast({ x: one.x, y: one.y, at: now, size: 3.4 });
    if (seen) for (const one of space.shells) if (one.ours && !seen.shells.some(({ id }) => id === one.id)) {
      if (!one.isBig) play(shot, ...from(one, HEARS.gun));
      else {
        play(boom, ...from(CANNON, HEARS.gun * 3));
        cannonShown.shotAt = now;
        harm.knock(space.cannon.aim + Math.PI, 0.5, now);
      }
    }
    if (seen && space.fit.up < seen.fit.up) for (const one of [...seen.shells.filter((one) => !one.ours && !space.shells.some(({ id }) => id === one.id)), ...seen.swarm.filter((one) => one.does === "dive" && !space.swarm.some(({ id }) => id === one.id))]) {
      const way = Math.atan2((one.y - DEEP / 2) / SHIELD.wide, (one.x - SHIELD.x) / SHIELD.long);
      strikes.push({ way, at: now });
      play(stopped, 0.8, from(one, 60)[1]);
    }
    // One more step of something. Only who stands near hears it, and who is far away sees the ship get better.
    if (seen && (BARS.some(([name]) => space.fit[name] > seen.fit[name]) || space.guns.some((gun, i) => gun.make !== seen.guns[i].make || gun.steps.some((step, k) => step > seen.guns[i].steps[k])))) play(built, ...from(BENCH, 40));
    if (seen && space.fit.crates > seen.fit.crates) beltAt = now;
    if (seen && space.fit.crates > seen.fit.crates) play(power, ...from(BELT, HEARS.hands), true);
    if (seen && space.fit.made !== seen.fit.made && space.seconds > 1) {
      hatchAt = now;
      play(slide, ...from({ x: 80.5, y: 0 }, 60), true);
    }
    // Our rounds that are gone before their time have hit.
    for (const one of seen?.shells ?? []) if (one.ours && one.left > 0.12 && !space.shells.some(({ id }) => id === one.id)) harm.blast({ x: one.x + one.vx * 0.03, y: one.y + one.vy * 0.03, at: now, size: one.isBig ? 10 : space.foeHull < seen.foeHull ? 2.6 : 1.1, way: one.isBig ? null : Math.atan2(-one.vy, -one.vx) });
    // The shot of a rail gun goes on through the guard, so the flash is where it passed the middle of it.
    for (const { isRail, age, x, y, toX, toY } of space.sparks) if (isRail && age < 0.12 && seen && space.foeHull < seen.foeHull) {
      const long = Math.hypot(toX - x, toY - y), far = ((foe.x - x) * (toX - x) + (foe.y - y) * (toY - y)) / long;
      harm.blast({ x: x + ((toX - x) / long) * far, y: y + ((toY - y) / long) * far, at: now, size: 7 });
    }
    // Whichever is lost goes up in flames.
    const lost = space.hull === 0 && space.over < 80 ? { x: WIDE / 2, y: DEEP / 2, wide: WIDE, deep: DEEP } : space.foeHull === 0 && space.guard < NOWHERE ? { x: foe.x, y: foe.y, wide: 40, deep: 16 } : null;
    if (lost && now - wreckAt > 55 && harm.count < 26) {
      wreckAt = now;
      harm.blast({ x: lost.x + (Math.random() - 0.5) * lost.wide, y: lost.y + (Math.random() - 0.5) * lost.deep, at: now + Math.random() * 120, size: 3 + 6 * Math.random() ** 2 });
    }
    seen = space;
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (isResized) resize();
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    push();
    const all = room.draw(now), near = (one, to, far) => Math.hypot(one.x - to.x, one.y - to.y) < far;
    me = all.find((one) => one.id === room.you) ?? null;
    const loose = all.filter((one) => one.id >= CELL), cells = loose.filter(isCell), ship = all.find((one) => one.id === SHIP), foe = all.find((one) => one.id === FOE), space = room.space;
    const powered = SOCKETS.map((socket) => cells.some((cell) => near(cell, socket, SEATED)));
    // As in `pilot` in space.blood.
    const at = (spot, isOn = true) => (isOn ? all.find((one) => one.id < SHIP && one.work && !one.isUp && one.breath >= 0 && near(one, spot, SEAT_REACH)) : null);
    const pilot = at(SEAT, powered[3]), gunners = GUNS.map((gun) => at(gun.stand, powered[gun.isUpper ? 0 : 1])), navigator = at(NAVIGATOR, powered[4]), builder = at(BENCH), cannoneer = all.find((one) => one.id < SHIP && one.work && one.isUp && one.breath >= 0 && near(one, CANNON, SEAT_REACH));
    const heldBy = (one) => (one.grab && !one.isUp && one.breath >= 0 && one !== pilot && one !== builder && !gunners.includes(one) ? loose.filter((it) => !isOnBelt(it) && near(one, it, REACH + reachOf(it) + ARM)) : []);
    /** The extinguisher that someone wants to spray with, one with foam if they have it, and which way. As in `Space.spray` in live/battle.blood. */
    const nozzleOf = (one) => {
      if (one.work || one.pick < 1 || one.pick > WAYS) return null;
      const all = heldBy(one).filter(isCan), it = all.find(({ breath }) => breath > 0) ?? all[0];
      return it ? { it, way: ((one.pick - 1) / WAYS) * Math.PI * 2, isFull: it.breath > 0 } : null;
    };
    /** Where there is something to do as long as it has power, and who does it already. */
    const posts = [{ kind: "steer", stand: SEAT, isOn: powered[3], by: pilot }, { kind: "map", stand: NAVIGATOR, isOn: powered[4], by: navigator }, { kind: "build", stand: BENCH, isOn: true, by: builder }, { kind: "cannon", stand: CANNON.stand, isOn: true, by: cannoneer, isUp: true }, ...GUNS.map((gun, i) => ({ kind: "gun", stand: gun.stand, isOn: powered[gun.isUpper ? 0 : 1], by: gunners[i] }))].map((one) => ({ isUp: false, ...one, x: one.stand.x, y: one.stand.y }));
    // The camera glides after us, and takes as long on every screen.
    const part = isPlaced ? 1 - Math.exp(-7 * seconds) : 1;
    // Everyone sees how it ends.
    const gun = me && me === cannoneer ? CANNON : (GUNS[me ? gunners.indexOf(me) : -1] ?? null), built = gun && gun !== CANNON && space ? space.guns[GUNS.indexOf(gun)] : null, isNarrow = Boolean(gun) && !space?.over, isHelm = Boolean(me && me === pilot && ship) && !space?.over, isWide = isHelm || space?.over > 0;
    scale += ((isNarrow ? fit(sightOf(gun)) : isHelm ? helmScale(ship) : isWide ? wide : base) - scale) * part;
    steers += ((isHelm ? 1 : 0) - steers) * part;
    const view = isNarrow ? sightOf(gun) : isHelm ? helmView() : isWide ? BOTH : DECK;
    narrow += ((isNarrow ? 1 : 0) - narrow) * part;
    const to = [place(width, view.left, view.right, me?.x ?? WIDE / 2), place(height, view.top, view.bottom, me?.y ?? DEEP / 2)];
    left += (to[0] - left) * part;
    top += (to[1] - top) * part;
    // Who is upstairs sees the room there, and from outside, the turret has its roof on.
    loft += ((me?.isUp && !gun && !space?.over ? 1 : 0) - loft) * (isPlaced ? 1 - Math.exp(-9 * seconds) : 1);
    roof += ((gun || isWide ? 1 : me?.isUp ? 0.28 : 0.1) - roof) * part;
    isPlaced = Boolean(me);
    if (gun) lastGun = gun;
    if (space && foe) notice(space, foe, now);
    if (space) danger.update(space, Boolean(me && me === pilot));
    if (space && ship) goal.update(space, ship, Boolean(me && Math.hypot(me.vx, me.vy) > 3), Boolean(me && (me === pilot || gun || isNavigator || isBuilder)));
    if (me) {
      myGun = gun;
      isNavigator = powered[4] && me.work && me.breath >= 0 && near(me, NAVIGATOR, SEAT_REACH);
      isBuilder = me === builder && !space.over;
      const mine = heldBy(me), post = me === pilot ? "steer" : gun === CANNON ? "cannon" : gun ? "gun" : isNavigator ? "map" : isBuilder ? "build" : null, isMoving = Math.hypot(me.vx, me.vy) > 3;
      if (mine.length) gripAt = now;
      else if (now - gripAt > WAIT) isGripped = false;
      const hole = space.holes.find((hole) => !me.isUp && near(me, hole, PATCH_REACH));
      can = mine.filter(isCan).sort((a, b) => b.breath - a.breath)[0] ?? null;
      // What E or the button began ends by itself: when it is done, when we are not there any more, or when the power is gone.
      if (job) {
        if (job.kind === "patch" ? hole && !post : post === job.kind) job.at = now;
        else if (post || now - job.at > WAIT) job = null;
      }
      // A finger can't feel when a cell is in its place, so there the socket takes it.
      if (thumb.isTouch && isGripped) for (const cell of mine) if (isCell(cell)) {
        if (takenFrom && !near(cell, takenFrom, 2)) takenFrom = null;
        if (SOCKETS.some((socket) => socket !== takenFrom && near(cell, socket, 0.9))) isGripped = false;
      }
      // What there is to do here, for E and the button.
      const nearest = (all, reach) => all.filter((one) => near(me, one, reach(one))).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
      const place = nearest(posts.filter((one) => !one.by && one.isUp === me.isUp), () => SEAT_REACH), it = nearest(loose.filter((one) => !me.isUp && !isOnBelt(one)), (one) => REACH + reachOf(one) + ARM);
      const closer = place?.isOn && it && Math.hypot(it.x - me.x, it.y - me.y) < Math.hypot(place.stand.x - me.x, place.stand.y - me.y);
      if (space.over || me.breath < 0) offer = null;
      else if (post) offer = null;
      else if (hole && !place?.isOn) offer = { kind: "patch", at: hole };
      else if (mine.length) offer = { kind: "drop", at: mine[0] };
      else if (place?.isOn && !closer) offer = { kind: place.kind, at: place.stand };
      else if (it) offer = { kind: "take", at: it };
      else if (place) offer = { kind: "power", at: place.stand };
      else offer = null;
      // To patch ends by itself or when one walks away, so there is nothing to press meanwhile.
      const isRepair = job?.kind === "patch", canSpray = Boolean(can) && isGripped && !job && offer?.kind === "drop";
      thumb.show({ use: canSpray ? "spray" : isRepair ? job.kind : gun && job ? "shoot" : isBuilder && job ? "build" : post || job ? null : offer?.kind, isOff: isRepair || (canSpray && !can.breath) || offer?.kind === "power" || (isBuilder && !bench.canBuild()), isPost: Boolean(job) && !isRepair, canDrop: Boolean(can) && isGripped && !job, hasStick: !isNavigator && !space.over, canReload: gun === CANNON && canReload(space.cannon) });
      if (isMoving) toDo.delete("run");
      if (lastPost && !post) toDo.delete(lastPost);
      lastPost = post;
      if (built?.heat > 0.1) toDo.delete(built.make === RAIL ? "rail" : "gun");
      if (gun === CANNON && space.cannon.load > 0) toDo.delete("cannon");
      if (can) toDo.delete("fire");
      if (can && isSpraying) toDo.delete("spray");
      if (loose.some(isOnBelt) || space.fit.crates) toDo.delete("loot");
      if (lastHeld && !mine.length) toDo.delete("drop");
      lastHeld = mine.length;
      // A fire is more urgent than anything else, for whoever is not at a post. The other hints are about keys.
      const next = can && !thumb.isTouch && !post && toDo.has("spray") ? "spray" : space.fires.length && !post && toDo.has("fire") ? "fire" : !post && !toDo.has("run") && toDo.has("loot") && loose.some(isCrate) ? "loot" : built?.make === RAIL ? (toDo.has("rail") ? "rail" : null) : thumb.isTouch ? null : [post ?? "run"].find((one) => toDo.has(one));
      if (next && hints[next] !== hint.textContent) hint.textContent = hints[next];
      hint.classList.toggle("gone", !next);
    }

    if (space) bench.update(space, isBuilder && Boolean(me));
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    if (!ship || !foe) return;
    const [homeLeft, homeTop] = [left, top], [swingX, swingY] = harm.swing(now), hung = camera.move(ship, space.heading, seconds), much = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : steers;
    left += swingX + hung.x * width * much;
    top += swingY + hung.y * height * much;
    lean = hung.lean * much;
    // Many large pictures get very small out here, and would flicker.
    c.imageSmoothingQuality = "high";
    drawSky(ship, space.heading, [left - homeLeft, top - homeTop]);
    drawGlare(ship, space, now, false);
    if (isAwaited(space) && !space.over) drawBeacon(ship, space, now);
    burn(ship, space, seconds);
    drawFlames(now);
    drawPlaces(ship, space.heading, now);
    if (space.guard < NOWHERE) drawFoe(foe, space, now);
    if (space.swarm.length) pests.draw(space, onDeck(space.nests[space.nest], ship, space.heading), now);
    aboard();
    c.globalAlpha = space.hull === 0 ? Math.max(0, 1 - space.over / 90) : 1;
    const [whole] = sheets, isNear = scale > wide * 1.2;
    for (const one of whole ? (isNear ? sheets : [whole]) : []) c.drawImage(one.canvas, one.x, one.y, one.canvas.width / one.scale, one.canvas.height / one.scale);
    c.globalAlpha = 1;
    harm.drawMarks(now);
    const known = new Map(room.people.map((one) => [one.id, one]));
    for (const id of gaits.keys()) if (!known.has(id)) gaits.delete(id);
    moveDoors(all, now, seconds);
    drawDoors();
    ROOMS.forEach((one, i) => drawThin(one, space.air[i]));
    drawDim(powered);
    drawReactor(ship, now, seconds);
    sound(all, powered, heldBy, nozzleOf, space, now);
    drawRack();
    moveFoam(all, nozzleOf, now, seconds);
    blaze.drawFloor(space.fires, now);
    harm.drawHoles(space.holes, now, roomAround);
    const hasCell = Boolean(me) && heldBy(me).some(isCell), hasCrate = Boolean(me) && heldBy(me).some(isCrate);
    SOCKETS.forEach((socket, i) => drawSocket(socket, powered[i], hasCell && (i !== 5 || space.fit.shield > 0), now));
    drawBelt(hasCrate, loose.some(isOnBelt), now);
    drawLast(now);
    drawHatch(now);
    drawWheel(powered[3], ship);
    drawWay();
    for (const one of posts) if (!one.by && !one.isUp) drawPost(one, offer?.at === one.stand);
    blaze.draw(({ x, y }, far) => left + (x + far) * scale > 0 && top + (y + far) * scale > 0 && left + (x - far) * scale < width && top + (y - far) * scale < height);
    if (space.fit.foam) for (const fire of space.fires) drawFoam(fire, space.fit.foam, now);
    drawFloorFoam();
    const inHands = new Set(all.filter((one) => one.id < SHIP).flatMap(heldBy));
    for (const one of loose) if (!inHands.has(one) && !isOnBelt(one)) drawReady(one, offer?.kind === "take" && offer.at.id === one.id);
    for (const one of loose) isCrate(one) ? drawCrate(one, now) : isCell(one) ? drawCell(one) : drawCan(one, all.find((who) => who.id < SHIP && heldBy(who).includes(one)), nozzleOf, seconds, now);
    /** Someone, as much as one `sees` of them. */
    const drawOne = (one, sees = 1) => {
      const cell = heldBy(one)[0], hole = one.work && !one.isUp && one.breath >= 0 && space.holes.find((hole) => near(one, hole, PATCH_REACH));
      const nozzle = nozzleOf(one), aimed = GUNS[gunners.indexOf(one)];
      const [does, to] = one === pilot ? ["hold", WHEEL] : one === cannoneer ? ["hold", { x: one.x + Math.cos(space.cannon.aim) * 9, y: one.y + Math.sin(space.cannon.aim) * 9 }] : aimed ? ["hold", aimed] : one === navigator ? ["work", CONSOLE] : one === builder ? ["work", DESK] : nozzle ? ["carry", { x: one.x + Math.cos(nozzle.way) * 3, y: one.y + Math.sin(nozzle.way) * 3 }] : cell ? ["carry", cell] : hole ? ["work", hole] : [];
      drawRunner(one, known.get(one.id), seconds, does, to, sees);
    };
    const crew = all.filter((one) => known.has(one.id));
    for (const one of crew) if (!one.isUp && !isOnStairs(one)) drawOne(one);
    drawFlyingFoam();
    GUNS.forEach((gun, i) => drawGun(gun, space.guns[i], barrels[i], powered[gun.isUpper ? 0 : 1], gunners[i], seconds, now));
    // The floor above, and who is there. From below, one hardly sees them, the less the further up the stairs they are.
    if (loft > 0.01) drawLoft(posts.find((one) => one.isUp), offer);
    for (const one of crew) if (one.isUp || isOnStairs(one)) drawOne(one, one.isUp ? loft + (1 - loft) * (1 - 0.6 * Math.min(1, (STAIRS.halfway - one.x) / 3)) : 1);
    drawCannon(space.cannon, cannoneer, gun === CANNON, seconds, now);
    drawShield(space.fit, now);
    for (const shell of space.shells) drawShell(shell);
    for (const spark of space.sparks) spark.isRail ? drawBeam(spark) : drawBolt(spark, now);
    harm.drawBlasts(now, 1.2 / scale);
    for (const one of crew) drawName(one, known.get(one.id), one.isUp === Boolean(me?.isUp) ? 1 : 0.45);
    if (offer && !thumb.isTouch && !me?.work) drawKey(offer);
    if (narrow > 0.01) drawDark();
    if (gun === CANNON && !thumb.isTouch && canReload(space.cannon)) drawKey({ kind: "reload", at: { x: CANNON.x, y: CANNON.y - 7 } });
    if (gapTo(space, ship) < 0) drawGlare(ship, space, now, true);
    [left, top] = [homeLeft, homeTop];
    if (me && !space.over) drawAlarms(space, now);
    drawHullLeft(space.hull, now);
    if (space.over > ENDING && !end) main.append((end = ending({ isWon: space.hull > 0, line: verdict(space) })));
    if (space.over) return;
    if (me && me === pilot) drawCompass(ship, space, now);
    else if (isNavigator) drawMap(ship, foe, space, now);
  }

  /** Where a place on the deck is on the screen, in pixels of the page. The ship leans around its middle. */
  function onScreen(x, y) {
    const [dx, dy, sin, cos] = [x - WIDE / 2, y - DEEP / 2, Math.sin(lean), Math.cos(lean)];
    return [left + (WIDE / 2 + dx * cos - dy * sin) * scale, top + (DEEP / 2 + dx * sin + dy * cos) * scale];
  }

  /** From here on, draw in units of the deck. */
  function aboard() {
    const unit = devicePixelRatio * scale, [x, y] = onScreen(0, 0), [sin, cos] = [Math.sin(lean), Math.cos(lean)];
    c.setTransform(unit * cos, unit * sin, -unit * sin, unit * cos, x * devicePixelRatio, y * devicePixelRatio);
  }

  /** How far one sees from the ship, in units: to the corners of the screen, also when the ship is not in the middle of it. */
  const sees = () => Math.max(260, (Math.hypot(width, height) / scale) * 0.8 + 60);

  /** Where a place in space is on our deck, or would be if that went on. */
  function onDeck({ x, y }, ship, heading) {
    const [dx, dy, sin, cos] = [x - ship.x, y - ship.y, Math.sin(heading), Math.cos(heading)];
    return { x: WIDE / 2 + dx * cos + dy * sin, y: DEEP / 2 - dx * sin + dy * cos };
  }

  /** Stars go by as the ship flies, the near ones faster. */
  function drawSky(ship, heading, [dx, dy]) {
    // Turned around the middle of the screen, so there have to be stars as far as its corners.
    const ratio = devicePixelRatio, long = Math.hypot(canvas.width, canvas.height), unit = Math.sqrt(scale * Math.max(scale, wide)) * ratio, [sin, cos] = [Math.sin(heading), Math.cos(heading)];
    // They are far away, so they get closer together only half as much as the rest when one sees more. They go along with the camera like the rest, the deeper the less.
    sky = sky ? { x: sky.x + (ship.x - sky.shipX) * unit, y: sky.y + (ship.y - sky.shipY) * unit, shipX: ship.x, shipY: ship.y } : { x: 0, y: 0, shipX: ship.x, shipY: ship.y };
    const [asideX, asideY] = [(dx * cos - dy * sin) * ratio, (dx * sin + dy * cos) * ratio];
    c.setTransform(1, 0, 0, 1, canvas.width / 2, canvas.height / 2);
    c.rotate(lean - heading);
    // The faster, the longer their trails, or one wouldn't see how fast it is.
    const wrap = (x, long) => ((x % long) + long) % long, trail = 0.03 + Math.min(Math.hypot(ship.vx, ship.vy), 150) * 0.0008;
    for (const { x, y, depth } of STARS) {
      const size = depth * 2.4 * ratio, longX = ship.vx * depth * unit * trail, longY = ship.vy * depth * unit * trail;
      const sx = wrap(x * long - (sky.x - asideX) * depth, long) - long / 2, sy = wrap(y * long - (sky.y - asideY) * depth, long) - long / 2;
      c.strokeStyle = depth > 0.45 ? "#eadccb" : "#8a5a5e";
      c.lineWidth = size;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(sx + longX + 0.01, sy + longY);
      c.stroke();
    }
  }

  /** How loud something is for us, and from which side it comes. `far` is where one doesn't hear it any more. */
  const from = ({ x, y }, far) => (me ? [Math.max(0, 1 - Math.hypot(me.x - x, me.y - y) / far) ** 1.5, (x - me.x) / 20] : [0, 0]);
  /** The nearest of them, as loud as it is for us. */
  const nearestOf = (all, far) => all.map((one) => from(one, far)).reduce((a, b) => (b[0] > a[0] ? b : a), [0, 0]);

  /** The sounds of the crew and of the ship: power that comes and goes, what hands take and let go, and what goes on and on. */
  function sound(all, powered, heldBy, nozzleOf, space, now) {
    powered.forEach((isOn, i) => {
      const socket = heard.sockets[i];
      // How things were when we came is not news, and a cell that slides through its socket or shakes in it isn't either, so it has to stay so for a moment.
      if (socket.isOn === undefined || socket.isOn === isOn) return Object.assign(socket, { isOn, at: now });
      if (now - socket.at < 200) return;
      play(power, ...from(SOCKETS[i], HEARS.hands), isOn);
      Object.assign(socket, { isOn, at: now });
    });
    const crew = all.filter((one) => one.id < SHIP);
    for (const one of crew) {
      const hands = heard.hands.get(one.id) ?? { isFull: heldBy(one).length > 0, at: now }, isFull = heldBy(one).length > 0;
      heard.hands.set(one.id, hands);
      if (hands.isFull === isFull || now - hands.at < 250) continue;
      play(isFull ? take : drop, ...from(one, HEARS.hands), isFull && heldBy(one).some(isCan));
      Object.assign(hands, { isFull, at: now });
    }
    // The valve opens, and when it runs empty, it spits. Whoever still tries only hears it click.
    for (const one of crew) {
      const nozzle = nozzleOf(one), is = nozzle ? (nozzle.isFull ? "full" : "empty") : null, was = heard.sprays.get(one.id) ?? null;
      if (is === was) continue;
      if (is === "full") play(burst, ...from(one, HEARS.trouble));
      else if (is === "empty") play(dry, ...from(one, HEARS.trouble), was === "full");
      heard.sprays.set(one.id, is);
    }
    const spraying = crew.map((one) => [one, nozzleOf(one)]).filter(([, nozzle]) => nozzle?.isFull).map(([one, { it }]) => [...from(one, HEARS.trouble), 0.85 + 0.25 * it.breath]).sort((a, b) => b[0] - a[0])[0];
    for (const id of heard.hands.keys()) if (!crew.some((one) => one.id === id)) heard.hands.delete(id);
    if (space.over) return keep({});
    const outside = all.find((one) => one.id === SHIP), gap = outside ? gapTo(space, outside) : Infinity;
    // Of all rail guns that charge, the one that is the loudest for us
    const charging = barrels.map(({ charge }, i) => [charge, ...from(GUNS[i], HEARS.charge)]).filter(([part]) => part > 0).sort((a, b) => b[1] - a[1])[0];
    // The nearer to the reactor, the louder.
    keep({
      hum: [me ? heat * (0.5 + 0.5 * from(REACTOR, 60)[0]) : 0],
      // From the stern or the bow, wherever the star is now
      roar: [Math.min(1, Math.max(0, 1 - gap / HEARS.blast)) ** 1.5, outside ? (Math.cos(Math.atan2(space.star.y - outside.y, space.star.x - outside.x) - space.heading)) * 0.7 : 0],
      ...thrust(),
      leak: nearestOf(space.holes, HEARS.trouble),
      fire: nearestOf(space.fires, HEARS.trouble),
      engine: [...from(REACTOR, HEARS.engine), 0.94 + 0.16 * heat],
      charge: charging ? [charging[1] * (0.4 + 0.6 * charging[0]), charging[2], 0.6 + 1.1 * charging[0]] : [0],
      gatling: nearestOf(GUNS.filter((_, i) => barrels[i].isRoaring), HEARS.gun),
      flame: nearestOf(GUNS.filter((_, i) => barrels[i].isBurning), HEARS.gun),
      spray: spraying ?? [0],
    });
  }
  /** Through the steel, the engines are heard all over the ship, louder and clearer near the stern. Whoever steers hears them as from outside. The third number is how clear, in cents. */
  function thrust() {
    if (!me) return {};
    const isPilot = me.work && Math.hypot(me.x - SEAT.x, me.y - SEAT.y) < SEAT_REACH, close = Math.max(isPilot ? 0.7 : 0, 1 - Math.max(0, me.x) / WIDE), much = Math.max(burns.ahead, burns.brakes * 0.5, (burns.left + burns.right) * 0.3);
    return { thrust: [much ** 0.7 * (0.35 + 0.65 * close), burns.brakes > burns.ahead ? 0.5 : -0.5 * Math.min(1, me.x / 20), 5700 * much * (0.35 + 0.5 * close)] };
  }
  const heard = { sockets: SOCKETS.map(() => ({ isOn: undefined, at: 0 })), hands: new Map(), sprays: new Map() };

  /** Doors open for whoever comes near, and for a cell that slides through, and shut half a second after the last one. */
  function moveDoors(all, now, seconds) {
    DOORS.forEach(({ x, y, half }, i) => {
      const door = doors[i], isNear = all.some((one) => {
        if (one.id >= SHIP && one.id < CELL) return false;
        // What lies still in its socket close by doesn't keep a door open.
        const reach = one.id < SHIP || Math.hypot(one.vx, one.vy) > 1 ? DOOR.opens : 1.5;
        return Math.abs(one.x - x) < reach && Math.abs(one.y - y) < half + reach / 2;
      });
      if (isNear) door.nearAt = now;
      const isOpening = now - door.nearAt < 500;
      if (door.isOpening !== undefined && door.isOpening !== isOpening && me) play(slide, ...from({ x, y }, DOOR.hears), isOpening);
      // Whoever comes on board finds them as they are.
      if (door.isOpening === undefined) door.part = isOpening ? 1 : 0;
      door.isOpening = isOpening;
      door.part = Math.max(0, Math.min(1, door.part + (isOpening ? seconds / 0.27 : -seconds / 0.4)));
    });
  }
  const doors = DOORS.map(() => ({ part: 0, nearAt: -Infinity, isOpening: undefined }));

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

  /** The reactor glows in every room's dark, and more while the engines push. It breathes slowly: what blinks is urgent. */
  function drawReactor({ px, py, vx, vy }, now, seconds) {
    const { x, y, core, light } = REACTOR, isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wanted = Math.min(1, 0.35 + 0.02 * Math.hypot(vx, vy) + 0.35 * Math.max(Math.abs(px ?? 0), Math.abs(py ?? 0)));
    heat += (wanted - heat) * (1 - Math.exp(-2 * seconds));
    const glow = heat * (isStill ? 1 : 1 + 0.12 * Math.sin(now / 900));
    c.save();
    c.beginPath();
    c.rect(0, 0, 11, DEEP);
    c.clip();
    c.globalCompositeOperation = "lighter";
    for (const [reach, inner, outer, part] of [[light, "#ff4a26", "#ff4a2600", 0.3], [core, "#ff8a4a", "#ff4a2600", 0.55]]) {
      const shine = c.createRadialGradient(x, y, 0, x, y, reach);
      shine.addColorStop(0, inner);
      shine.addColorStop(1, outer);
      c.globalAlpha = Math.min(1, part * glow);
      c.fillStyle = shine;
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }
    c.restore();
  }
  let heat = 0.35;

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
    aboard();
    for (const one of ENGINES) drawPlume(one, Math.PI, burns.ahead, 12, now);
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
    const reach = half * most * 1.3, [sx, sy] = [left + x * scale, top + y * scale];
    if (power < 0.03 || sx + reach * scale < 0 || sy + reach * scale < 0 || sx - reach * scale > width || sy - reach * scale > height) return;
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

  /** One of `SIGNS` with its middle at a place, `size` units large. */
  function drawSign(kind, x, y, size, color, thick = 2.2) {
    c.save();
    c.translate(x - size / 2, y - size / 2);
    c.scale(size / 24, size / 24);
    c.strokeStyle = color;
    c.lineWidth = thick;
    c.lineCap = c.lineJoin = "round";
    c.stroke(shapes[kind]);
    c.restore();
  }

  /** A ring in bone, which is around everything that can be used, and around nothing else. With `isNear`, it is what our hands would take now. */
  function drawRing(x, y, reach, isNear, isOn = true) {
    if (isNear) {
      c.lineWidth = 0.55;
      c.strokeStyle = "#ffffff30";
      c.beginPath();
      c.arc(x, y, reach, 0, 7);
      c.stroke();
    }
    c.lineWidth = isNear ? 0.2 : 0.12;
    c.strokeStyle = isNear ? "#fff" : isOn ? "#eadccb" : "#eadccb60";
    if (!isOn) c.setLineDash([0.4, 0.4]);
    c.beginPath();
    c.arc(x, y, reach, 0, 7);
    c.stroke();
    c.setLineDash([]);
  }

  /** A socket for a cell, with the same sign as on the cells. It lights up, and the name of its room with it, when a cell sits in it. Who carries one sees where it can go. */
  function drawSocket({ x, y, name, at }, isOn, isWanted, now) {
    if (isOn) {
      c.lineWidth = 0.16;
      c.strokeStyle = "#ff6a2c";
      c.beginPath();
      c.arc(x, y, CELL_REACH + 0.3, 0, 7);
      c.stroke();
    } else {
      c.fillStyle = "#050507b0";
      c.beginPath();
      c.arc(x, y, CELL_REACH + 0.3, 0, 7);
      c.fill();
      drawSign("power", x, y, 1.2, isWanted ? "#fff" : "#eadccba0");
      drawRing(x, y, CELL_REACH + 0.3, isWanted);
      // Slowly, because only what is urgent blinks.
      if (isWanted) drawRing(x, y, CELL_REACH + 0.75 + 0.2 * Math.sin(now / 300), false);
    }
    c.font = `${1.6}px Anton, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = isOn || isWanted ? "#d8d0c2" : "#7b7e86";
    c.fillText(name.toUpperCase(), ...at);
  }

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

  /** Where to stand for something, with its sign on the floor. Without power it is only a broken line. */
  function drawPost({ kind, x, y, isOn }, isNear) {
    c.fillStyle = isOn ? "#eadccb1c" : "#05050760";
    c.beginPath();
    c.arc(x, y, 1.6, 0, 7);
    c.fill();
    drawRing(x, y, 1.6, isNear && isOn, isOn);
    drawSign(kind, x, y, 1.7, isOn ? (isNear ? "#fff" : "#eadccb") : "#eadccb60");
  }

  /** What is at the foot of the stairs: where they lead, in the same letters as the names of the sockets, and an arrow that way. */
  function drawWay() {
    c.font = "1.6px Anton, sans-serif";
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillStyle = "#d8d0c2";
    c.fillText("CANNON", 80, 8.7);
    c.strokeStyle = "#d8d0c2";
    c.lineWidth = 0.2;
    c.lineCap = "butt";
    c.beginPath();
    for (const x of [78.4, 79]) for (const [dx, dy] of [[0.45, -0.55], [0, 0], [0.45, 0.55]]) c[dy < 0 ? "moveTo" : "lineTo"](x + dx, 8.65 + dy);
    c.stroke();
  }

  /** How much of the room of the cannon one sees, and how much of its roof, both up to 1. */
  let loft = 0, roof = 0;
  /** The room upstairs. The deck below gets dark meanwhile. */
  function drawLoft(post, offer) {
    const { picture, scale: zoom, x, y } = LOFT;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 0.66 * loft;
    c.fillStyle = "#050507";
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.restore();
    c.globalAlpha = loft;
    c.imageSmoothingQuality = "high";
    if (picture.naturalWidth) c.drawImage(picture, x, y, picture.naturalWidth / zoom, picture.naturalHeight / zoom);
    if (!post.by && loft > 0.5) drawPost(post, offer?.at === post.stand);
    c.globalAlpha = 1;
  }

  /** The main cannon as it is shown: where it points, and when it last shot. */
  const cannonShown = { aim: null, shotAt: -Infinity, load: 0, smoke: [] };
  /** The main cannon, from outside. Whoever is at it also sees its shots, as three parts of a ring around it, which fill again while it loads, and which way it still has to turn. */
  function drawCannon({ aim, shots, load }, gunner, isMine, seconds, now) {
    const shown = cannonShown, { picture, scale: zoom } = TURRET, { x, y, barrel } = CANNON, since = now - shown.shotAt, isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
    if (isMine) {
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
      if (cannonWay !== null && Math.abs(turn(0, cannonWay - aim, 1)) > 0.03) {
        c.lineWidth = 0.5;
        c.strokeStyle = "#eadccb";
        c.beginPath();
        for (const [far, aside] of [[13, -0.035], [14.4, 0], [13, 0.035]]) c.lineTo(Math.cos(cannonWay + aside) * far, Math.sin(cannonWay + aside) * far);
        c.stroke();
      }
    }
    c.rotate(shown.aim);
    if (isMine) {
      c.strokeStyle = "#eadccb60";
      c.lineWidth = 0.14;
      c.setLineDash([0.8, 1.4]);
      c.beginPath();
      c.moveTo(barrel + 1.5, 0);
      c.lineTo(75, 0);
      c.stroke();
      c.setLineDash([]);
    }
    c.globalAlpha = alpha;
    // It jumps back after a shot, and comes forward again slowly.
    const back = isStill || since > 900 ? 0 : 0.9 * Math.min(1, since / 40) * (1 - since / 900) ** 2, [wide, deep] = [picture.naturalWidth / zoom, picture.naturalHeight / zoom];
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

  /** Around something that one can take along. */
  function drawReady(it, isNear) {
    drawRing(it.x, it.y, reachOf(it) + (isCrate(it) ? 0.5 : 0.35), isNear);
  }

  /** The key for what is near, above it, with one word. On a phone, the button says it. */
  function drawKey({ kind, at }) {
    if (kind === "drop" && (isClicked || isSpraying || !toDo.has("drop"))) return;
    const key = kind === "power" ? "" : kind === "reload" ? "R" : "E", word = WORDS[kind].toUpperCase();
    const x = Math.round(left + at.x * scale), y = Math.round(top + (at.y - 1.6) * scale - 20);
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    c.font = '15px Anton, sans-serif';
    c.textBaseline = "middle";
    c.textAlign = "left";
    const cap = key && c.measureText(key).width + 14, long = c.measureText(word).width, from = x - (cap + long + 22) / 2;
    c.fillStyle = "#0b0c0fe0";
    c.fillRect(from, y - 15, cap + long + 22, 30);
    if (key) {
      c.fillStyle = "#eadccb";
      c.fillRect(from + 4, y - 11, cap, 22);
      c.fillStyle = "#0b0c0f";
      c.fillText(key, from + 11, y + 1);
    }
    c.fillStyle = key ? "#f2f2f2" : "#a2a2a2";
    c.fillText(word, from + cap + 11, y + 1);
    aboard();
  }

  /** How each gun is shown: its make, where it points, how far its barrels are turned, in pictures, and how fast, how hot it was, when it last shot, and the smoke that rises from it. */
  const barrels = GUNS.map(() => ({ aim: null, turned: 0, spin: 0, heat: 0, load: 0, shotAt: 0, smoke: [], make: 0, isRoaring: false, charge: 0, isBurning: false, flames: [] }));
  /** The one that we had last, for the dark around it while it goes away. */
  let lastGun = GUNS[0];

  /** One of our guns. The barrels of a Gatling turn while it shoots, and glow the hotter they are. When a gun is too hot, it smokes until it is cold. */
  function drawGun(gun, one, shown, isOn, gunner, seconds, now) {
    const { aim, heat, isJammed, load, make } = one, values = valuesOf(one), pulls = Boolean(isOn && gunner?.grab && !isJammed), wasLoad = shown.load;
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
    const full = make === RAIL ? Math.min(1, load / (values[1] * 20)) : 0;
    if (full === 1 && wasLoad < load) play(charged, ...from(gun, 6));
    // The slowest one shoots ten times a second.
    const isRoaring = !make && now - shown.shotAt < 170;
    if (shown.isRoaring && !isRoaring) play(echo, ...from(gun, HEARS.gun));
    Object.assign(shown, { heat, load, make, isRoaring, charge: full, isBurning: pulls && make === FLAMES });
    drawFlame(gun, shown, values, seconds, now);
    const isShooting = !make && now - shown.shotAt < 90, back = isShooting ? 0.12 * Math.random() : 0, out = gun.isUpper ? -1 : 1;
    const [tx, ty] = [gun.x + Math.cos(shown.aim) * (BARREL - 0.4), gun.y + Math.sin(shown.aim) * (BARREL - 0.4)];
    if (isJammed && Math.random() < seconds * 22) shown.smoke.push({ x: tx, y: ty, vx: Math.random() * 2 - 1, vy: out * (1.5 + Math.random() * 2), at: now });
    shown.smoke = shown.smoke.filter((one) => now - one.at < 1100);
    c.save();
    c.translate(gun.x, gun.y);
    c.rotate(shown.aim);
    if (gunner && make === FLAMES) {
      c.strokeStyle = "#eadccb40";
      c.lineWidth = 0.1;
      c.setLineDash([0.5, 0.9]);
      c.beginPath();
      c.moveTo(BARREL + 1, 0);
      c.arc(BARREL, 0, values[1], -values[2] / 2, values[2] / 2);
      c.closePath();
      c.stroke();
      c.setLineDash([]);
    } else if (gunner) {
      c.strokeStyle = "#eadccb50";
      c.lineWidth = 0.1;
      c.setLineDash([0.5, 0.9]);
      c.beginPath();
      c.moveTo(BARREL + 0.8, 0);
      c.lineTo(42, 0);
      c.stroke();
      c.setLineDash([]);
    }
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

  /** A soft light, on whatever is there. */
  function halo(x, y, reach, color, alpha) {
    if (alpha < 0.02) return;
    const light = c.createRadialGradient(x, y, 0, x, y, reach);
    light.addColorStop(0, color);
    light.addColorStop(1, `${color}00`);
    c.globalAlpha = Math.min(1, alpha);
    c.fillStyle = light;
    c.fillRect(x - reach, y - reach, reach * 2, reach * 2);
  }

  /** A line that goes from one place to another in jerks, up to `far` to each side, another one each time. */
  function jag(x, y, toX, toY, far) {
    const long = Math.hypot(toX - x, toY - y) || 1, count = Math.max(3, Math.round(long / Math.max(0.3, far * 1.6))), [ax, ay] = [-(toY - y) / long, (toX - x) / long];
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 1; i < count; i++) {
      const part = i / count, off = (Math.random() * 2 - 1) * far;
      c.lineTo(x + (toX - x) * part + ax * off, y + (toY - y) * part + ay * off);
    }
    c.lineTo(toX, toY);
    c.stroke();
  }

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
    const gun = GUNS.reduce((best, one) => (Math.hypot(one.x - x, one.y - y) < Math.hypot(best.x - x, best.y - y) ? one : best)), wide = valuesOf(room.space.guns[GUNS.indexOf(gun)])[2];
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

  const dark = document.createElement("canvas");
  /** All that the gunner doesn't see: everything but a cone in front of the gun, and a little around it. It is drawn small, which makes its edges soft. */
  function drawDark() {
    const d = dark.getContext("2d"), part = 0.25, unit = scale * part, k = GUNS.indexOf(lastGun), isCannon = k < 0, { aim } = isCannon ? cannonShown : barrels[k], wide = isCannon ? CANNON_ARC : room.space.guns[k].make === FLAMES ? valuesOf(room.space.guns[k])[2] * 0.69 : 0, x = (left + lastGun.x * scale) * part, y = (top + lastGun.y * scale) * part;
    [dark.width, dark.height] = [width, height].map((long) => Math.ceil(long * part));
    d.fillStyle = "#050406";
    d.fillRect(0, 0, dark.width, dark.height);
    d.globalCompositeOperation = "destination-out";
    const far = (isCannon ? 100 : 86) * unit, light = d.createRadialGradient(x, y, 0, x, y, far);
    [[0, "#000"], [0.7, "#000"], [1, "#0000"]].forEach((stop) => light.addColorStop(...stop));
    d.fillStyle = light;
    for (let i = 0; i < 8; i++) {
      const aside = Math.max(ARC, wide) * (0.8 + i * 0.05);
      d.globalAlpha = 0.35;
      d.beginPath();
      d.moveTo(x, y);
      d.arc(x, y, far, aim - aside, aim + aside);
      d.fill();
    }
    const near = d.createRadialGradient(x, y, (isCannon ? 7 : 2) * unit, x, y, (isCannon ? 16 : 6) * unit);
    near.addColorStop(0, "#000");
    near.addColorStop(1, "#0000");
    d.globalAlpha = 1;
    d.fillStyle = near;
    d.fillRect(0, 0, dark.width, dark.height);
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    // From the top of the ship, one also sees a little of what is not in front of the cannon.
    c.globalAlpha = narrow * (isCannon ? 0.58 : 0.95);
    c.imageSmoothingEnabled = true;
    c.drawImage(dark, 0, 0, width, height);
    c.globalAlpha = 1;
  }

  /** How the guard is shown: who it is, where its head was, from the middle of our ship, with the newest first, and how long it has been lost. */
  let foeShown = { kind: null, trail: [], lostAt: 0 };

  /** Whoever comes for us. Its name, and what it still takes, are at the top of the screen (`threat.js`). */
  function drawFoe({ x, y, angle }, space, now) {
    const { kind } = space.places[space.guard], foe = FOES[kind] ?? FOES.raider, hull = space.foeHull;
    if (foeShown.kind !== kind) foeShown = { kind, trail: [], lostAt: 0 };
    if (hull > 0) foeShown.lostAt = now;
    // On its way below us, all of it gets smaller towards its middle, and darker. Then it can't be hit, and passes under the hull.
    const deep = depthOf(foe, x, y), far = 1 - (1 - SUNK.size) * deep;
    const part = (one, px, py, way, size = 1, alpha = 1) => {
      const picture = pictureOf(one);
      if (!picture.naturalWidth) return;
      // The leviathan is long, so each part of it has a depth of its own. They stay where they are, or there would be gaps between them.
      const isLong = kind === "gate", low = isLong ? depthOf(foe, px, py) : deep, unit = foe.scale / size / (isLong ? 1 - 0.12 * low : far), [wide, tall] = [picture.naturalWidth / unit, picture.naturalHeight / unit];
      c.save();
      if (isLong) c.translate(px, py);
      else c.translate(x + (px - x) * far, y + (py - y) * far);
      c.rotate(way);
      c.globalAlpha = alpha * gone;
      c.imageSmoothingQuality = "high";
      c.drawImage(picture, -one[1] / unit, -one[2] / unit, wide, tall);
      if (low) {
        c.globalAlpha *= SUNK.dark * low;
        c.drawImage(shadeOf(one), -one[1] / unit, -one[2] / unit, wide, tall);
      }
      c.restore();
    };
    // What is lost burns out.
    const burnt = Math.max(0, 1 - Math.max(0, now - foeShown.lostAt - 1200) / 1600);
    // From the helm one sees further than to where the page knows of it, so it comes out of the dark there.
    const gone = burnt * (kind === "gate" ? 1 : Math.max(0, Math.min(1, (SEEN - Math.hypot(x - WIDE / 2, y - DEEP / 2)) / 70)));
    if (kind === "wreck") {
      const left = Math.max(hull > 0 ? 1 : 0, Math.min(TICKS, Math.ceil(hull / TICK_HULL))), drunk = 1 - space.hull / HULL;
      for (let i = 0; i < left; i++) {
        // They swarm around the middle, each on a way of its own, and look at us.
        const way = i * 2.4 + Math.sin(now / 900 + i * 1.7) * 0.3, far = i ? 3.6 * Math.sqrt(i) + Math.sin(now / 600 + i * 2.1) * 0.9 : 0, [px, py] = [x + Math.cos(way) * far, y + Math.sin(way) * far], look = angle + Math.sin(now / 340 + i * 3) * 0.25;
        part(foe.parts.all, px, py, look);
        if (drunk > 0) part(foe.parts.fed, px, py, look, 1, drunk);
      }
    } else if (kind === "gate") {
      drawLeviathan(x, y, angle, foe, part);
    } else part(foe.parts.all, x, y, angle);
    c.globalAlpha = 1;
    if (foe.heat && hull > 0) {
      const [hx, hy, reach] = foe.heat.map((one) => (kind === "gate" ? one : one * far)), [gx, gy] = [x + hx * Math.cos(angle) - hy * Math.sin(angle), y + hx * Math.sin(angle) + hy * Math.cos(angle)], light = c.createRadialGradient(gx, gy, 0, gx, gy, reach * 2.6);
      ["#ff6a2c55", "#ff4a2622", "#ff4a2600"].forEach((color, i) => light.addColorStop(i / 2, color));
      c.globalAlpha = (0.8 + 0.2 * Math.sin(now / 420)) * (1 - 0.8 * deep) * gone;
      c.fillStyle = light;
      c.fillRect(gx - reach * 2.6, gy - reach * 2.6, reach * 5.2, reach * 5.2);
      c.globalAlpha = 1;
    }
  }

  /** Its head is where the guard is, and the rest of it follows on the way that the head took. */
  function drawLeviathan(x, y, angle, foe, part) {
    const { trail } = foeShown;
    // It swims along with us, so what counts is its way around our ship.
    const here = [x - WIDE / 2, y - DEEP / 2];
    if (!trail.length) for (let far = 0; far <= 160; far += 2) trail.push([here[0] - Math.cos(angle) * far, here[1] - Math.sin(angle) * far]);
    while (Math.hypot(here[0] - trail[0][0], here[1] - trail[0][1]) >= 2) {
      const far = Math.hypot(here[0] - trail[0][0], here[1] - trail[0][1]);
      trail.unshift([trail[0][0] + ((here[0] - trail[0][0]) * 2) / far, trail[0][1] + ((here[1] - trail[0][1]) * 2) / far]);
      if (trail.length > 100) trail.pop();
    }
    const first = Math.hypot(here[0] - trail[0][0], here[1] - trail[0][1]);
    const at = (behind) => {
      if (behind <= first) return first ? here.map((one, i) => one + ((trail[0][i] - one) * behind) / first) : here;
      const n = Math.min(trail.length - 2, Math.floor((behind - first) / 2)), rest = (behind - first) / 2 - n;
      return trail[n].map((one, i) => one + (trail[n + 1][i] - one) * rest);
    };
    for (const [name, behind, size] of SPINE) {
      const [px, py] = at(behind), [ax, ay] = at(Math.max(0, behind - 6)), [bx, by] = at(behind + 6);
      part(foe.parts[name], px + WIDE / 2, py + DEEP / 2, behind ? Math.atan2(ay - by, ax - bx) : angle, size);
    }
  }

  /** A shell and its trail. Where one of theirs will hit the hull, a ring closes in, so that one can get away. */
  function drawShell({ x, y, vx, vy, left, ours, isBig }) {
    if (isBig) {
      c.save();
      c.globalCompositeOperation = "lighter";
      halo(x, y, 2.6, "#ff8a3c", 0.7);
      c.restore();
    }
    const long = isBig ? 0.13 : ours ? 0.05 : 0.12, trail = c.createLinearGradient(x, y, x - vx * long, y - vy * long);
    trail.addColorStop(0, isBig ? "#fff0d8" : ours ? "#eadccb" : "#ff4258");
    trail.addColorStop(1, "#ff425800");
    c.strokeStyle = trail;
    c.lineWidth = isBig ? 0.9 : ours ? 0.22 : 0.5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - vx * long, y - vy * long);
    c.stroke();
    const landing = ours ? null : landingOf({ x, y, vx, vy, left });
    if (!landing) return;
    const [toX, toY, soon] = landing;
    c.strokeStyle = "#ff4258";
    c.lineWidth = 0.12;
    // It comes up softly, and is clearest just before.
    c.globalAlpha = Math.max(0, Math.min(1, 1.25 - soon * 0.6));
    for (const reach of [0.5, 0.5 + soon * 2]) {
      c.beginPath();
      c.arc(toX, toY, reach, 0, 7);
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  /** The walls around a place, and how much air is in there. */
  function roomAround(x, y) {
    const i = Math.max(0, ROOMS.findIndex(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1));
    return [ROOMS[i], room.space.air[i]];
  }

  /** Frost that grows into a box from its sides. `cold` is how far it got, up to 1, and `alpha` how much one sees of it. */
  function growFrost(x0, y0, x1, y1, cold, alpha) {
    const wide = x1 - x0, deep = y1 - y0;
    c.globalAlpha = alpha;
    const far = 0.3 + 1.7 * cold;
    for (const [x, y, dx, dy] of [[x0, y0, 0, far], [x0, y1, 0, -far], [x0, y0, far, 0], [x1, y0, -far, 0]]) {
      const ice = c.createLinearGradient(x, y, x + dx, y + dy);
      ["#bfe9ffa0", "#bfe9ff30", "#bfe9ff00"].forEach((color, i) => ice.addColorStop(i / 2, color));
      c.fillStyle = ice;
      c.fillRect(x, y, dx || wide, dy || deep);
    }
    c.strokeStyle = "#dff4ff";
    c.lineWidth = 0.035;
    c.beginPath();
    // Needles of ice, four for each unit. The sine makes each as long and as slanted as it was in the last frame.
    const needle = (x, y, dx, dy, i) => {
      const chance = Math.abs(Math.sin(i * 78.2) * 43.7) % 1, long = cold * (0.2 + 1.1 * chance ** 4), slant = Math.sin(i * 5.3) * long * 0.8;
      c.moveTo(x, y);
      c.lineTo(x + dx * long + dy * slant, y + dy * long + dx * slant);
    };
    for (let i = 0; i < wide * 4; i++) {
      needle(x0 + i / 4, y0, 0, 1, i + 1);
      needle(x0 + i / 4, y1, 0, -1, i + 501);
    }
    for (let i = 0; i < deep * 4; i++) {
      needle(x0, y0 + i / 4, 1, 0, i + 1001);
      needle(x1, y0 + i / 4, -1, 0, i + 1501);
    }
    c.stroke();
    c.globalAlpha = 1;
  }

  /** The less air there is in a room, the darker and colder it gets: frost grows in from its walls, and blinks when one can't breathe in there. */
  function drawThin([x0, y0, x1, y1], air) {
    if (air > 0.98) return;
    c.save();
    c.beginPath();
    for (const [x, y] of BOARD) c.lineTo(x, y);
    c.clip();
    const cold = 1 - air;
    c.globalAlpha = cold * 0.6;
    c.fillStyle = "#04080d";
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    growFrost(x0, y0, x1, y1, cold, 0.1 + cold * 0.4 + (air < THIN ? 0.2 * Math.sin(last / 160) : 0));
    c.restore();
  }

  // ---- What the navigator and the helmsman see over the ship ----

  /** An angle in space as people say it: 0 is up on the star map, and 90 to the right. */
  const degrees = (angle) => ((Math.round((angle * 180) / Math.PI + 90) % 360) + 360) % 360;
  const three = (n) => String(n).padStart(3, "0") + "\u00b0";

  /** A sheet of the ship's steel with something on it, in pixels of the page. */
  function drawPanel(x, y, wide, deep) {
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    const steel = c.createLinearGradient(0, y, 0, y + deep), cut = 14;
    steel.addColorStop(0, "#1b2028f4");
    steel.addColorStop(1, "#090a0df4");
    c.beginPath();
    for (const [px, py] of [[x + cut, y], [x + wide - cut, y], [x + wide, y + cut], [x + wide, y + deep - cut], [x + wide - cut, y + deep], [x + cut, y + deep], [x, y + deep - cut], [x, y + cut]]) c.lineTo(px, py);
    c.closePath();
    c.fillStyle = steel;
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = "#4a4e57";
    c.stroke();
    c.fillStyle = "#a3182c";
    c.fillRect(x + cut, y - 1, wide - cut * 2, 3);
  }

  function say(text, x, y, size, color, font = "Anton, sans-serif", align = "center") {
    c.font = `${size}px ${font}`;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  /** How fast that is, as a number and its unit, with a minus when it goes back. The ship is large and space is larger, so these are not the meters on board:
   *  below 1 km/s, it is slow enough to take a core. */
  function paceOf({ vx, vy }, heading) {
    // A bit more, so that what is 1 km/s but for the last digit is shown as that.
    const meters = (Math.hypot(vx, vy) * 1000) / SLOW + 0.01, isBack = vx * Math.cos(heading) + vy * Math.sin(heading) < 0;
    const [number, unit] = meters < 1000 ? [Math.floor(meters / 10) * 10, "m/s"] : [(Math.floor(meters / 100) / 10).toFixed(1), "km/s"];
    return [(isBack && meters >= 10 ? "\u2212" : "") + number, unit];
  }

  /** What the helmsman goes by: a compass, as a tape that goes by under a mark, and how fast the ship is. Where to go is for the navigator to say, until the Gate is awake: that one has a ring on the tape, for the mark to be in. */
  function drawCompass(ship, space, now) {
    const { heading } = space, wide = Math.min(440, width - 230), x = width / 2, y = 12, ahead = (heading * 180) / Math.PI + 90, each = wide / 90;
    drawPanel(x - wide / 2, y, wide, 74);
    c.save();
    c.beginPath();
    c.rect(x - wide / 2 + 6, y, wide - 12, 74);
    c.clip();
    for (let at = Math.ceil((ahead - 50) / 5) * 5; at < ahead + 50; at += 5) {
      const px = x + (at - ahead) * each, isLong = at % 10 === 0;
      c.fillStyle = isLong ? "#eadccb" : "#6b6f78";
      c.fillRect(px - 1, y + 6, 2, isLong ? 12 : 7);
      const round = ((at % 360) + 360) % 360;
      if (at % 30 === 0) say({ 0: "N", 90: "E", 180: "S", 270: "W" }[round] ?? round, px, y + 29, 14, round % 90 ? "#a2a2a2" : "#ff4258");
    }
    // Which way it really flies, when that isn't where the bow points: two small marks around the place on the tape. Further round than the tape goes, they are at its end.
    const along = ship.vx * Math.cos(heading) + ship.vy * Math.sin(heading), across = ship.vy * Math.cos(heading) - ship.vx * Math.sin(heading), slip = Math.atan2(across, along);
    if (along > 0 && Math.hypot(along, across) > SLOW / 2 && Math.abs(slip) > 0.05) {
      const px = x + Math.max(16 - wide / 2, Math.min(wide / 2 - 16, slip * (180 / Math.PI) * each));
      c.strokeStyle = "#bfe9ff";
      c.lineWidth = 2.5;
      c.beginPath();
      for (const side of [-1, 1]) for (const [k, [dx, dy]] of [[5, 5], [9, 11], [5, 17]].entries()) c[k ? "lineTo" : "moveTo"](px + dx * side, y + dy);
      c.stroke();
    }
    c.restore();
    c.fillStyle = "#ff4258";
    c.beginPath();
    for (const [px, py] of [[x - 7, y - 2], [x + 7, y - 2], [x, y + 10]]) c.lineTo(px, py);
    c.fill();
    // Side by side, and smaller on a phone. The number ends where its unit begins, so that neither moves when it gets longer.
    const size = Math.min(26, wide / 6.5), aside = Math.min(70, wide / 4), [number, unit] = paceOf(ship, heading);
    say(three(degrees(heading)), x - aside, y + 55, size, "#f2f2f2");
    say(number, x + aside + 2, y + 55, size, "#f2f2f2", undefined, "right");
    say(unit, x + aside + 6, y + 57, size * 0.46, "#a2a2a2", '"IBM Plex Mono", monospace', "left");
    if (!isAwaited(space)) return;
    const gate = gateOf(space), way = Math.atan2(gate.y - ship.y, gate.x - ship.x) - heading, off = Math.atan2(Math.sin(way), Math.cos(way)) * (180 / Math.PI) * each, edge = wide / 2 - 20;
    // Inside of it, every way is right.
    if (Math.hypot(gate.x - ship.x, gate.y - ship.y) < GATE_REACH) return;
    c.strokeStyle = "#ff8a3c";
    c.lineWidth = 3.5;
    c.globalAlpha = 0.85 + 0.15 * Math.sin(now / 500);
    c.beginPath();
    if (Math.abs(off) < edge) c.arc(x + off, y + 11, 10, 0, 7);
    else {
      // It is further round than the tape goes, on this side.
      const side = Math.sign(off), px = x + side * edge;
      for (const [dx, dy] of [[0, -9], [9, 0], [0, 9]]) c.lineTo(px + dx * side, y + 37 + dy);
    }
    c.stroke();
    c.globalAlpha = 1;
  }

  /** The star map, and where whoever comes after us is in space, as the page has it on our deck. */
  function drawMap(ship, foe, space, now) {
    const [fx, fy] = [foe.x - WIDE / 2, foe.y - DEEP / 2], [sin, cos] = [Math.sin(space.heading), Math.cos(space.heading)];
    // On a phone on its side, the button to leave is next to it.
    map.draw(ship, { x: ship.x + fx * cos - fy * sin, y: ship.y + fx * sin + fy * cos }, space, space.cores, aim ?? mouse, now, { width, height, beside: thumb.isTouch && height < 480 ? 102 : 0 });
  }

  // ---- What is out there ----

  /** The light of the star that blew up, on its side of the sky. One always knows where it is, and it grows as the blast comes nearer. In there, it comes in from all sides. */
  function drawGlare(ship, space, now, isInside) {
    const [sx, sy] = [space.star.x - ship.x, space.star.y - ship.y], far = Math.hypot(sx, sy) || 1, [sin, cos] = [Math.sin(space.heading - lean), Math.cos(space.heading - lean)], [dx, dy] = [(sx * cos + sy * sin) / far, (sy * cos - sx * sin) / far];
    const gap = gapTo(space, ship), isStill = matchMedia("(prefers-reduced-motion: reduce)").matches, flicker = isStill ? 1 : 0.88 + 0.08 * Math.sin(now / 90) + 0.04 * Math.sin(now / 37);
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    if (isInside) {
      const much = Math.min(1, -gap / 80), reach = Math.hypot(width, height) / 2, light = c.createRadialGradient(width / 2 - dx * reach * 0.25, height / 2 - dy * reach * 0.25, reach * 0.45, width / 2, height / 2, reach * 1.1);
      [`${VIOLET} / 0`, `${VIOLET} / 0.28`, "240 214 255 / 0.75"].forEach((color, i) => light.addColorStop(i / 2, `rgb(${color})`));
      c.globalAlpha = much * flicker;
      c.fillStyle = light;
    } else {
      const near = Math.max(0, 1 - Math.max(0, gap) / 900), long = Math.abs(dx) * width + Math.abs(dy) * height, [x, y] = [width / 2 + (dx * long) / 2, height / 2 + (dy * long) / 2], deep = long * (0.25 + 0.35 * near);
      const light = c.createLinearGradient(x, y, x - dx * deep, y - dy * deep);
      [0.55, 0.16, 0].forEach((alpha, i) => light.addColorStop(i / 2, `rgb(${VIOLET} / ${alpha})`));
      c.globalAlpha = (0.2 + 0.8 * near ** 2) * flicker;
      c.fillStyle = light;
    }
    c.fillRect(0, 0, width, height);
    c.globalAlpha = 1;
  }

  /** The places as large as they are, where they are from our deck, and the blast behind them. There is one warm light where there is something to get. */
  function drawPlaces(ship, heading, now) {
    const space = room.space, far = Math.max(400, sees());
    c.save();
    // From here on in units of space, turned with the ship
    c.translate(WIDE / 2, DEEP / 2);
    c.rotate(-heading);
    c.translate(-ship.x, -ship.y);
    const ring = (reach, wide, color, dash = []) => {
      c.lineWidth = wide;
      c.strokeStyle = color;
      c.setLineDash(dash);
      c.beginPath();
      c.arc(0, 0, reach, 0, 7);
      c.stroke();
      c.setLineDash([]);
    };
    // A picture around a place, where 1 of `alpha` is all of it
    const show = (name, alpha = 1) => {
      const { naturalWidth: w, naturalHeight: h } = pictures[name];
      if (!w || alpha <= 0) return;
      c.globalAlpha = Math.min(1, alpha);
      c.drawImage(pictures[name], -w / 2 / PLACE_SCALE, -h / 2 / PLACE_SCALE, w / PLACE_SCALE, h / PLACE_SCALE);
      c.globalAlpha = 1;
    };
    const glow = (x, y, reach, color) => {
      const light = c.createRadialGradient(x, y, 0, x, y, reach);
      ["#ffe2b8", color, "#d9431f00"].forEach((one, i) => light.addColorStop([0, 0.25, 1][i], one));
      c.fillStyle = light;
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    };
    for (const { kind, x, y } of space.places) if (kind === "rocks") drawStones(x, y, ship);
    for (const it of space.nests) {
      if (Math.hypot(it.x - ship.x, it.y - ship.y) > sees()) continue;
      c.save();
      c.translate(it.x, it.y);
      pests.drawSalvage(it, gapTo(space, it) <= 0, now);
      c.restore();
    }
    space.places.forEach(({ x, y, kind, isDone, isFree }, i) => {
      if (Math.hypot(x - ship.x, y - ship.y) > sees()) return;
      const isBurnt = gapTo(space, { x, y }) <= 0, isLit = !isDone && !isBurnt, isCargo = kind === "barge";
      c.save();
      c.translate(x, y);
      if (kind === "gate") {
        drawGate(Math.hypot(x - ship.x, y - ship.y), space, now, { show, glow, ring });
      } else if (kind === "yard") {
        show("yard");
        if (!isBurnt) show("yard-light", 0.85 + 0.15 * Math.sin(now / 500));
        // The arms swing slowly, each in its own time
        YARD_ARMS.forEach(([ax, ay, angle], k) => {
          c.save();
          c.translate(ax + Math.sin(now / 2900 + k * 2) * 3, ay);
          c.rotate(angle + Math.sin(now / 1700 + k * 1.3) * 0.4);
          show("yard-arm");
          if (!isBurnt) show("yard-arm-light");
          c.restore();
        });
      } else show(kind);
      // It lies there until it has woken up, and then it is the guard.
      if (kind === "rocks" && !isDone && !isFree && space.guard !== i && SLEEPER.picture.naturalWidth) {
        const { picture, scale, origin } = SLEEPER, breath = 1 + 0.012 * Math.sin(now / 900);
        c.save();
        c.translate(SLEEPER.x, SLEEPER.y);
        c.scale(breath / scale, breath / scale);
        c.drawImage(picture, -origin[0], -origin[1]);
        c.restore();
      }
      if (isLit && kind !== "yard" && kind !== "gate") glow(0, 0, (isCargo ? 6 : 10) + Math.sin(now / 400), isCargo ? "#ffc46a" : "#ff6a2c");
      if (kind !== "gate" && (isLit || kind === "yard")) {
        // How near to come, and how much of what is there is on board
        ring(NEAR, 0.4, kind === "yard" ? "#7fc0ff60" : isCargo ? "#ffc46a60" : "#ff6a2c60", [2, 3]);
        if (space.at === i && space.taken > 0) {
          c.lineWidth = 1.4;
          c.strokeStyle = "#ffe2b8";
          c.beginPath();
          c.arc(0, 0, NEAR, -Math.PI / 2, -Math.PI / 2 + space.taken * Math.PI * 2);
          c.stroke();
        }
      }
      c.restore();
    });
    drawBlast(c, { ...space.star, reach: space.blast }, [ship.x - far, ship.y - far, ship.x + far, ship.y + far]);
    c.restore();
  }

  /** The belt of stones around the rocks, as far as one can see it. It lies deeper than we fly, so it is darker, and nobody bumps into it. */
  function drawStones(x, y, ship) {
    const far = sees();
    c.globalAlpha = 0.62;
    for (const stone of ROCKS) {
      const [sx, sy] = [x + stone.x, y + stone.y], one = STONES[stone.kind], { naturalWidth: w, naturalHeight: h } = one.picture;
      if (!w || Math.hypot(sx - ship.x, sy - ship.y) > far) continue;
      one.small ??= shrink(one.picture, 0.2);
      const long = stone.size / Math.max(w, h), isSmall = stone.size * scale * devicePixelRatio < 110;
      c.save();
      c.translate(sx, sy);
      c.rotate(stone.turn);
      c.drawImage(isSmall ? one.small : one.picture, (-w * long) / 2, (-h * long) / 2, w * long, h * long);
      c.restore();
    }
    c.globalAlpha = 1;
  }

  /** The Gate, around 0, 0. Its sockets show how many cores it still needs. With all of them on board, it glows a little and has the outline of our ship in its middle, turned as we are: that is where to stop.
   * Then light runs once around the ring, from the top, and when it is all lit, we are through. `far` is how far away we are. */
  function drawGate(far, space, now, { show, glow, ring }) {
    const cores = space.cores, open = space.opened, isAwake = cores >= CORES, isIn = isAwake && far < GATE_REACH, breath = 0.5 + 0.5 * Math.sin(now / 700), top = -Math.PI / 2, end = top + open * Math.PI * 2;
    if (isAwake) glow(0, 0, 40 + open * 80, `rgb(255 ${Math.round(74 + open * 140)} ${Math.round(38 + open * 130)} / ${0.15 + open * 0.6})`);
    show("gate");
    if (isAwake) show("gate-light", 0.12 + 0.1 * breath);
    if (open > 0) {
      c.save();
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 80, top, end);
      c.clip();
      show("gate-light");
      c.restore();
      if (open < 1) glow(Math.cos(end) * GATE_RING, Math.sin(end) * GATE_RING, 12, "#ff6a2c");
    }
    GATE_SOCKETS.forEach((way, k) => {
      const [x, y] = [Math.cos(way) * GATE_RING, Math.sin(way) * GATE_RING];
      if (k < cores) return glow(x, y, isAwake ? 12 : 8, "#ff6a2c");
      c.lineWidth = 0.7;
      c.strokeStyle = `rgb(234 220 203 / ${0.35 + 0.35 * breath})`;
      c.beginPath();
      c.arc(x, y, 6, 0, 7);
      c.stroke();
    });
    if (!isAwake) return;
    // As near as this is enough, and it is brighter while it counts.
    ring(GATE_REACH, isIn ? 0.9 : 0.5, isIn ? "#ff8a3c" : "#ff6a2c90", isIn ? [] : [2, 3]);
    const outline = outlineOf(), alpha = Math.min(1, Math.max(0, far - 12) / 30) * (0.55 + 0.25 * breath);
    if (!outline || alpha <= 0) return;
    const [{ x, y }] = PICTURES;
    c.save();
    c.rotate(space.heading);
    c.globalAlpha = alpha;
    c.drawImage(outline, x - WIDE / 2, y - DEEP / 2, outline.width / OUTLINE, outline.height / OUTLINE);
    c.restore();
  }

  /** The edge of our ship in bone, with `OUTLINE` pixels for a unit, or null until its picture is there. */
  function outlineOf() {
    const [{ picture, scale: size }] = PICTURES;
    if (outline || !picture.naturalWidth) return outline;
    const shape = shrink(picture, OUTLINE / size), ink = shape.getContext("2d");
    ink.globalCompositeOperation = "source-in";
    ink.fillStyle = "#eadccb";
    ink.fillRect(0, 0, shape.width, shape.height);
    outline = document.createElement("canvas");
    [outline.width, outline.height] = [shape.width, shape.height];
    const o = outline.getContext("2d");
    for (let i = 0; i < 16; i++) o.drawImage(shape, Math.cos((i * Math.PI) / 8) * 4, Math.sin((i * Math.PI) / 8) * 4);
    o.globalCompositeOperation = "destination-out";
    o.drawImage(shape, 0, 0);
    // A little of it inside too, so that it reads as a ship and not as lines
    o.globalCompositeOperation = "source-over";
    o.globalAlpha = 0.12;
    o.drawImage(shape, 0, 0);
    return outline;
  }
  const OUTLINE = 5;
  let outline = null;

  /** The light of the Gate once it is awake, which everyone sees from anywhere: where it is, or at the edge of the screen on its side. The nearer, the brighter. */
  function drawBeacon(ship, space, now) {
    const gate = gateOf(space), [dx, dy] = [gate.x - ship.x, gate.y - ship.y], [sin, cos] = [Math.sin(space.heading), Math.cos(space.heading)], [mx, my] = [width / 2, height / 2];
    const [px0, py0] = onScreen(WIDE / 2 + dx * cos + dy * sin, DEEP / 2 - dx * sin + dy * cos), [x, y] = [px0 - mx, py0 - my], part = Math.min(1, mx / Math.max(1, Math.abs(x)), my / Math.max(1, Math.abs(y)));
    // The further it comes onto the screen, the more its own light is enough.
    const fade = 1 - Math.max(0, Math.min(mx - Math.abs(x), my - Math.abs(y))) / (45 * scale);
    if (fade <= 0) return;
    const near = Math.max(0, 1 - Math.hypot(dx, dy) / 1600), reach = Math.max(width, height) * 0.36 * (0.7 + 0.5 * near), [px, py] = [mx + x * part, my + y * part], light = c.createRadialGradient(px, py, 0, px, py, reach);
    ["#ffe2b8", "#ff8a3c90", "#ff4a2638", "#ff4a2600"].forEach((color, i) => light.addColorStop([0, 0.12, 0.4, 1][i], color));
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    c.globalAlpha = fade * (0.55 + 0.35 * near) * (0.9 + 0.1 * Math.sin(now / 700));
    c.fillStyle = light;
    c.fillRect(px - reach, py - reach, reach * 2, reach * 2);
    c.globalAlpha = 1;
  }

  /** Rooms without power are dark. */
  function drawDim(powered) {
    c.save();
    c.beginPath();
    for (const [x, y] of BOARD) c.lineTo(x, y);
    c.clip();
    ROOMS.forEach(([x0, y0, x1, y1, socket], i) => {
      const isOn = socket === undefined || powered[socket];
      dims[i] += ((isOn ? 0 : 0.5) - dims[i]) * 0.08;
      if (dims[i] < 0.01) return;
      c.fillStyle = `rgb(5 5 8 / ${dims[i]})`;
      c.fillRect(x0, y0, x1 - x0, y1 - y0);
    });
    c.restore();
  }
  const dims = ROOMS.map(() => 0);

  /** Foam that falls on a fire from the ceiling, more with each step. */
  function drawFoam({ x, y }, foam, now) {
    c.fillStyle = "#eef4f8";
    for (let i = 0; i < foam * 5; i++) {
      const part = (now / 700 + i * 0.37) % 1, way = i * 2.4, far = 0.5 + ((i * 0.61) % 1) * 1.1;
      c.globalAlpha = 0.55 * (1 - part);
      c.beginPath();
      c.arc(x + Math.cos(way) * far, y + Math.sin(way) * far, 0.1 + part * 0.25, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  /** The places of the rack are dark, as what is still on board lies in them or somewhere else. */
  function drawRack() {
    const { places, wide, from, to } = RACK;
    for (const x of places) {
      const shade = c.createLinearGradient(0, from, 0, to);
      ["#07090d", "#0b0e14", "#11141a"].forEach((color, i) => shade.addColorStop(i / 2, color));
      c.fillStyle = shade;
      c.fillRect(x - wide / 2, from, wide, to - from);
    }
  }

  /** How far each extinguisher is swung to the front of who sprays with it, from 0 to 1, and which way. Only the picture is: in the rules it still hangs in their hands. */
  const swings = new Map();
  /** A fire extinguisher, with its hose to the right. A thin line around it shows how much foam is left, once some is gone or while someone has it. */
  function drawCan(it, holder, nozzleOf, seconds, now) {
    const picture = CAN_PICTURE.picture, wide = CAN_PICTURE.wide, nozzle = holder && nozzleOf(holder), swing = swings.get(it.id) ?? { part: 0, way: 0 };
    swings.set(it.id, swing);
    const isOut = nozzle?.it === it;
    if (isOut) swing.way = swing.part < 0.05 ? nozzle.way : turn(swing.way, nozzle.way, 1 - Math.exp(-20 * seconds));
    swing.part += ((isOut ? 1 : 0) - swing.part) * (1 - Math.exp(-16 * seconds));
    if (!holder) swing.part = 0;
    if (!picture.naturalWidth) return;
    let { x, y } = it, angle = holder ? Math.atan2(y - holder.y, x - holder.x) : y < 1.4 && roomAt(it) === 5 ? Math.PI / 2 : -0.6;
    if (holder) {
      x += (holder.x + Math.cos(swing.way) * 1.5 - x) * swing.part;
      y += (holder.y + Math.sin(swing.way) * 1.5 - y) * swing.part;
      angle = turn(angle, swing.way, swing.part);
    }
    // It has just come through the hatch, with the crates.
    const isNew = !holder && now - hatchAt < HATCH.long && roomAt(it) === 11, part = isNew ? Math.min(1, Math.max(0, (now - hatchAt - 250) / 800)) : 1;
    y -= (1 - part) ** 2 * (it.y + 2.2);
    c.save();
    c.globalAlpha = part && 1;
    c.translate(x, y);
    c.rotate(angle);
    c.drawImage(picture, -wide / 2, -wide / 2, wide, wide);
    c.restore();
    if (!holder && it.breath >= 0.995) return;
    const line = (color, share) => {
      c.strokeStyle = color;
      c.lineWidth = 0.17;
      c.beginPath();
      c.arc(x, y, 0.98, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2);
      c.stroke();
    };
    line("#0b0c0fa0", 1);
    if (it.breath > 0) line(it.breath < 0.25 ? "#ff4258" : "#eef4f8", it.breath);
  }

  /** Foam in the air and on the floor. It is only there to be seen, so each page has its own: `{ x, y, vx, vy, age, size, isDown }`. */
  let foam = [];
  const owed = new Map();
  function moveFoam(all, nozzleOf, now, seconds) {
    for (const one of all) {
      const nozzle = one.id < SHIP ? nozzleOf(one) : null;
      if (!nozzle?.isFull) {
        owed.delete(one.id);
        continue;
      }
      let due = (owed.get(one.id) ?? 0) + seconds;
      for (; due > FOAM.each; due -= FOAM.each) {
        const way = nozzle.way + (Math.random() + Math.random() - 1) * 0.42, fast = FOAM.speed * (0.55 + Math.random() * 0.5), sin = Math.sin(nozzle.way), cos = Math.cos(nozzle.way), start = { x: one.x + cos * 2.1, y: one.y + sin * 2.1 };
        if (isOpen(one, start)) foam.push({ ...start, vx: Math.cos(way) * fast + one.vx * 0.5, vy: Math.sin(way) * fast + one.vy * 0.5, age: Math.random() * 0.04, size: 0.3 + Math.random() * 0.35, isDown: false });
      }
      owed.set(one.id, due);
    }
    for (const one of foam) {
      one.age += seconds;
      if (one.isDown) continue;
      const slow = Math.exp(-2.2 * seconds), to = { x: one.x + one.vx * seconds, y: one.y + one.vy * seconds };
      const isStopped = !isOpen(one, to) || to.x < 0.3 || to.x > WIDE - 0.3 || to.y < 0.3 || to.y > DEEP - 0.3;
      if (!isStopped) Object.assign(one, to, { vx: one.vx * slow, vy: one.vy * slow });
      if (isStopped || one.age > FOAM.flies) Object.assign(one, { isDown: true, age: 0 });
    }
    foam = foam.filter((one) => !one.isDown || one.age < FOAM.lies).slice(-FOAM.most);
  }
  /** What lies there is a soft white patch, that shrinks and is gone after a while. */
  function drawFloorFoam() {
    for (const [color, more, up] of [["#8fa3b4", 0.1, 0.07], ["#e6edf2", 0, 0]]) {
      c.fillStyle = color;
      for (const { x, y, size, age, isDown } of foam) {
        if (!isDown) continue;
        const left = 1 - age / FOAM.lies;
        c.globalAlpha = 0.8 * Math.min(1, left * 2.5);
        c.beginPath();
        c.arc(x, y + up, (size + more) * (0.45 + 0.55 * left), 0, 7);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }
  function drawFlyingFoam() {
    c.fillStyle = "#f4f8fa";
    for (const { x, y, size, age, isDown } of foam) {
      if (isDown) continue;
      const part = Math.min(1, age / FOAM.flies);
      c.globalAlpha = 0.85 - part * 0.35;
      c.beginPath();
      c.arc(x, y, 0.1 + size * (0.25 + part), 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  /** A crate. When it has just come through the hatch, it still slides in, and the machine at the end of the belt hides it. */
  function drawCrate(it, now) {
    const { picture, wide } = CRATE_PICTURE, x = it.x, isNew = now - hatchAt < HATCH.long && roomAt(it) === 11;
    if (!picture.naturalWidth) return;
    const part = isNew ? Math.min(1, Math.max(0, (now - hatchAt - 250) / 800)) : 1, y = it.y - (1 - part) ** 2 * (it.y + 2.2);
    c.save();
    c.beginPath();
    c.rect(x - wide, y - wide, (isOnBelt(it) ? Math.min(x + wide, BELT.hidden) : x + wide) - x + wide, wide * 2);
    c.clip();
    c.globalAlpha = part && 1;
    c.drawImage(picture, x - wide / 2, y - wide / 2, wide, wide);
    c.restore();
  }

  /** The belt in the workshop. While somebody brings a crate, and while one is on it, arrows run along it. */
  function drawBelt(isWanted, isBusy, now) {
    const { x, y, wide, deep, hidden } = BELT, mid = y + deep / 2;
    if (!isBusy) {
      drawRing(x + 1, mid, 1, isWanted);
      drawSign("crate", x + 1, mid, 1.2, isWanted ? "#fff" : "#eadccb");
      if (isWanted) drawRing(x + 1, mid, 1.35 + 0.2 * Math.sin(now / 300), false);
    }
    if (!isWanted && !isBusy) return;
    c.save();
    c.beginPath();
    c.rect(x, y, hidden - x, deep);
    c.clip();
    c.strokeStyle = "#eadccb90";
    c.lineWidth = 0.16;
    c.beginPath();
    for (let i = -1; i < wide; i++) {
      const at = x + i + ((now / 1000) * 3) % 1;
      c.moveTo(at, mid - 0.6);
      c.lineTo(at + 0.4, mid);
      c.lineTo(at, mid + 0.6);
    }
    if (isBusy) c.stroke();
    c.restore();
  }

  /** The rest of the way of a crate that is in the ship already, under the machine. */
  function drawLast(now) {
    const { x, y, deep, hidden } = BELT, part = (now - beltAt) / 400, { picture, wide } = CRATE_PICTURE;
    if (part > 1 || !picture.naturalWidth) return;
    c.save();
    c.beginPath();
    c.rect(x, y - 1, hidden - x, deep + 2);
    c.clip();
    c.drawImage(picture, 53.6 + part * 1.2 - wide / 2, y + deep / 2 - wide / 2, wide, wide);
    c.restore();
  }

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

  /** The shields: a thin warm line around the ship for each shell that they stop, and one that grows while they charge for the next. Where something hits them, they light up. */
  function drawShield({ up, shield, charge }, now) {
    const line = (grow, from, to, color, thick) => {
      c.strokeStyle = color;
      c.lineWidth = Math.max(thick, 1.2 / scale);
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

  /** What the ship still takes, in the corner. What it just lost is hot, and cools down. */
  function drawHullLeft(hull, now) {
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    for (let i = 0; i < HULL; i++) {
      c.fillStyle = i >= hull ? "#2a2c32" : hull <= 5 ? "#ff4258" : "#d8d0c2";
      c.fillRect(16 + i * 9, height - 26, 6, 12);
      const age = (now - lostAt[i]) / 1000;
      if (i < hull || age > 1.5) continue;
      c.globalAlpha = Math.exp(-age * 3);
      c.fillStyle = age < 0.15 ? "#ffe2b8" : "#ff4a26";
      const more = 3 * Math.exp(-age * 9);
      c.fillRect(16 + i * 9 - more / 2, height - 26 - more, 6 + more, 12 + more * 2);
      c.globalAlpha = 1;
    }
  }

  /** Holes and fires that are too far away to see: a mark at the edge of the screen, on their side, that blinks. */
  function drawAlarms({ holes, fires }, now) {
    if (now % 900 > 600) return;
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    for (const { x, y, size } of [...holes, ...fires]) {
      const [px, py] = [left + x * scale, Math.max(100, Math.min(height - 60, top + y * scale))];
      if (px > 0 && px < width) continue;
      const side = px > 0 ? 1 : -1, at = px > 0 ? width - 14 : 14;
      c.fillStyle = size === undefined ? "#d8d0c2" : "#ff6a2c";
      c.beginPath();
      for (const [dx, dy] of [[0, 0], [-14, -10], [-14, 10]]) c.lineTo(at + dx * side, py + dy);
      c.fill();
    }
  }

  /** The legs and the body of a color, as large as they are drawn now, or null until they have come. */
  function mechOf(color) {
    if (!mechs.has(color)) mechs.set(color, ["legs", "body"].map((part) => load(`mech-${part}-${color}.webp`)));
    const pictures = mechs.get(color), size = scale > wide * 1.01 ? base : wide, key = `${color} ${size}`;
    if (!pictures.every((one) => one.complete && one.naturalWidth)) return null;
    if (!small.has(key)) small.set(key, pictures.map((one) => shrink(one, Math.min(1, (size * devicePixelRatio) / MECH.scale))));
    return small.get(key);
  }

  /** The short way round, a bit of it in each frame. */
  const turn = (from, to, part) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * part;

  /** One foot is heard and the other isn't, because with both, their small quick legs would rattle. The first step comes at once. `far` is how far they ran since the last frame. */
  function listenToSteps(gait, { id, x, y }, far, isHeavy) {
    if (!far) return (gait.sinceStep = MECH.stride);
    gait.sinceStep += far;
    const now = performance.now();
    if (gait.sinceStep < MECH.stride || now - gait.stepAt < 150) return;
    gait.sinceStep = 0;
    gait.stepAt = now;
    const [loud, side] = from({ x, y }, HEARS.step);
    play(step, id === room.you ? 0.8 : loud, side, isHeavy);
  }

  /** Someone from above. The legs go where they run, as fast as the floor goes by, and the body looks at what they do (`does`, at the place `to`). */
  function drawRunner({ id, x, y, vx, vy, breath }, { color, here }, seconds, does, to, sees = 1) {
    const speed = Math.hypot(vx, vy), isRunning = speed > 0.5, part = 1 - Math.exp(-14 * seconds);
    const gait = gaits.get(id) ?? { legs: Math.PI / 2, body: Math.PI / 2, far: 0, worked: 0, sinceStep: 0, stepAt: 0 };
    gaits.set(id, gait);
    const way = isRunning ? Math.atan2(vy, vx) : gait.body, look = to ? Math.atan2(to.y - y, to.x - x) : way;
    // Who pulls something runs backwards.
    const isBack = isRunning && Math.cos(way - look) < -0.2;
    if (breath >= 0) {
      gait.body = turn(gait.body, look, part);
      gait.legs = turn(gait.legs, isBack ? way + Math.PI : way, part);
      gait.far += speed * seconds * (isBack ? -1 : 1);
      gait.worked += seconds;
    }
    if (breath >= 0) listenToSteps(gait, { id, x, y }, isRunning ? speed * seconds : 0, does === "carry");
    const round = gait.far / MECH.stride, move = breath < 0 ? "down" : does === "carry" && !isRunning ? "hold" : does ?? (isRunning ? "run" : "idle");
    const pose = { legs: breath < 0 ? "down" : isRunning ? "run" : does ? "work" : "idle", body: move };
    c.globalAlpha = (here ? 1 : 0.35) * sees;
    c.fillStyle = "#0006";
    c.beginPath();
    c.arc(x + 0.08, y + 0.15, REACH, 0, 7);
    c.fill();
    const sheets = mechOf(color);
    if (sheets) ["legs", "body"].forEach((layer, i) => {
      const [first, count] = MECH[layer][pose[layer]], turned = layer === "body" && move === "work" ? gait.worked : round;
      const at = first + Math.floor((turned - Math.floor(turned)) * count), cell = sheets[i].width / 8, wide = MECH.cell / MECH.scale;
      c.save();
      c.translate(x, y);
      c.rotate(gait[layer]);
      c.drawImage(sheets[i], (at % 8) * cell, Math.floor(at / 8) * cell, cell, cell, -wide / 2, -wide / 2, wide, wide);
      c.restore();
    });
    else {
      c.fillStyle = COLORS[color];
      c.beginPath();
      c.arc(x, y, REACH, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    if (breath >= 0.99) return;
    // What is left of their breath, or how soon they come to
    c.lineWidth = 0.2;
    c.strokeStyle = breath < 0 ? "#ff4258" : "#f2f2f2";
    c.beginPath();
    c.arc(x, y, REACH + 0.25, -Math.PI / 2, -Math.PI / 2 + (breath < 0 ? 1 + breath : breath) * Math.PI * 2);
    c.stroke();
  }

  /** The power cell: a heavy black can that glows from inside, with the sign that its sockets have too. */
  function drawCell({ x, y }) {
    const glow = c.createRadialGradient(x, y, CELL_REACH * 0.5, x, y, CELL_REACH * 2.4);
    glow.addColorStop(0, "#d9431f90");
    glow.addColorStop(1, "#d9431f00");
    const disc = (reach, fill) => {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(x, y, reach, 0, 7);
      c.fill();
    };
    disc(CELL_REACH * 2.4, glow);
    disc(CELL_REACH, "#2a0616");
    disc(CELL_REACH * 0.8, "#d9431f");
    disc(CELL_REACH * 0.62, "#ffe2b8");
    drawSign("power", x, y, 0.95, "#2a0616", 3);
  }

  function drawName({ x, y }, { name, here }, sees = 1) {
    const size = Math.max(12 / scale, 0.42);
    c.font = `600 ${size}px "IBM Plex Mono", monospace`;
    c.textAlign = "center";
    c.textBaseline = "top";
    c.globalAlpha = (here ? 1 : 0.5) * sees;
    c.lineWidth = size * 0.35;
    c.lineJoin = "round";
    c.strokeStyle = "#0b0a0a";
    c.strokeText(name, x, y + REACH + 0.25);
    c.fillStyle = "#f2f2f2";
    c.fillText(name, x, y + REACH + 0.25);
    c.globalAlpha = 1;
  }

  frame = requestAnimationFrame(draw);
  return {
    stop() {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      listeners.abort();
      keep({});
    },
  };
}

/** The edge of the deck, and which of the `ROOMS` a place is in. */
/** A crate that is almost there is on it too, and out of everyone's hands. */
const isOnBelt = ({ id, x, y }) => id >= CRATE && x > BELT.x - 1.2 && x < BELT.x + BELT.wide && y > BELT.y - 1.2 && y < BELT.y + BELT.deep + 1.2;
const BOARD = [[0, 0], [WIDE - BOW, 0], [WIDE, BOW], [WIDE, DEEP - BOW], [WIDE - BOW, DEEP], [0, DEEP]];
/** Whether foam gets from one place to another nearby: in the same room, or through a door. All doors go to the hall. */
const isOpen = (a, b) => {
  const [i, k] = [roomAt(a), roomAt(b)];
  if (i === k) return true;
  const other = i === 0 ? k : k === 0 ? i : -1;
  if (other < 0) return false;
  if (other < 3) return Math.min(a.y, b.y) > 8 && Math.max(a.y, b.y) < 14;
  const isUpper = ROOMS[other][1] === 0, at = isUpper ? 7 : 15, x = a.x + ((b.x - a.x) * (at - a.y)) / (b.y - a.y || 1);
  return DOORWAYS[isUpper ? 0 : 1].some(([from, to]) => x > from && x < to);
};
const roomAt = ({ x, y }) => ROOMS.findIndex(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1);

/** Always the same stars, at places from 0 to 1. The deeper, the nearer they are. */
const STARS = (() => {
  let seed = 7;
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 230 }, () => ({ x: dice(), y: dice(), depth: 0.12 + dice() ** 3 * 0.6 }));
})();

/** A picture at `part` of its size. Making a large one much smaller in every frame would flicker. */
function shrink(picture, part) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
  [canvas.width, canvas.height] = [picture.naturalWidth, picture.naturalHeight].map((long) => Math.round(long * part));
  c.imageSmoothingQuality = "high";
  c.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** One of `PICTURES` as large as it is drawn, but never larger than it is. */
function drawSheet({ picture, scale, x, y }, wanted) {
  const to = Math.min(wanted, scale);
  return { canvas: shrink(picture, to / scale), scale: to, x, y };
}
