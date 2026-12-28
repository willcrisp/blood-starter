// The screen of a run: this file reads the keys, moves the camera, and puts everything together. What there is to see is in a file for each area: `ship.js`, `guns.js`, `swarm.js`, `score.js`, `scrap.js`, `boosts.js`, `relics.js`, `bosses.js`, `storm.js`, `fire.js`,
// `crates.js`, `crew.js`, `damage.js`, `clock.js` and `map.js`. What moves and how is in `live/`. docs/survival.md says where something new goes.

import { boostMarks, boosts } from "./boosts.js";
import { bossMarks, bosses, burningAt } from "./bosses.js";
import { cards } from "./cards.js";
import { clock } from "./clock.js";
import { REFILL, cargo, isFilling, landing } from "./crates.js";
import { REACH, crew as mechs } from "./crew.js";
import { damage } from "./damage.js";
import { ending, prepare, verdict } from "./ending.js";
import { fires, isBlaze, isBurning } from "./fire.js";
import { BLAST, COLLAPSE, BEAM, FLAMES, HEARS as LOUD, RAIL, RELOAD, armory, canReload, isRight, landingOf } from "./guns.js";
import { calmAt, canJump, hasJump, helm, pickOfBrake, pickOfStep, pushOfJump } from "./helm.js";
import { holes } from "./hole.js";
import { el } from "./kit.js";
import { map as chart } from "./map.js";
import { menu } from "./menu.js";
import { accompany } from "./music.js";
import { brush, isStill, turn } from "./paint.js";
import { isOn, power } from "./power.js";
import { DASH_LOAD, isDashing, powers } from "./powers.js";
import { relicMarks, relics } from "./relics.js";
import { score } from "./score.js";
import { scrap, scrapMarks } from "./scrap.js";
import { CANNON, DEEP, DROPS, GUNS, POWER, POWER_DESK, REACTORS, REPAIR, REPAIR_DESK, SEAT, SEAT_REACH, STAIRS, WHEEL, WIDE, isOnStairs, isOpen, roomAt, ship as hull } from "./ship.js";
import { blast, boom, built, burst, cards as cardsOut, collapse, drop, dry, hit, hole as opens, keep, lift, play, shot, held as stopped, jet, take, tick, toss, unplug, wave } from "./sound.js";
import { spread, springs } from "./spring.js";
import { drawGlare, drawStorm, gapTo, paintStorm } from "./storm.js";
import { swap } from "./swap.js";
import { MINE, TICK, blastOf, swarm } from "./swarm.js";
import { SIGNS, WORDS, thumbs } from "./use.js";

// The same as in live/space.blood.
const CAN = 65_100, CRATE = 65_200, CAN_REACH = 0.5, CRATE_REACH = 0.8, ARM = 0.5, SHIP = 64_000;
/** How far foam goes, and in how many ways one can spray: `SPRAY_REACH` and `WAYS` in live/. */
const SPRAY_REACH = 7, WAYS = 120;
/** From which number on `pick` says which way someone looks with an extinguisher while they don't spray, and in how many steps: `LOOK` and `LOOKS` in live/space.blood. */
const LOOK = 160, LOOKS = 60;
/** What `pick` says to put a crate down, as in live/crates.blood. */
const PUT_DOWN = 124;
const isCrate = ({ id }) => id >= CRATE, isCan = ({ id }) => id >= CAN && id < CRATE, reachOf = (it) => (isCrate(it) ? CRATE_REACH : CAN_REACH);
/** How far one hears what hands do, fires, the reactors, and the storm, in units. */
const HEARS = { hands: 22, trouble: 16, engine: 22, storm: 300 };
/** So much of the ship and of space around it one sees at a gun and at the helm, `[wide, deep]`, with the ship in the middle. Whoever steers sees even more the faster it flies. The crew sees so much around them, and the camera goes along. */
const FIGHT = [250, 190], AROUND = [52, 42], DECK = { left: -8, right: WIDE + 8, top: -7, bottom: DEEP + 7 };
/** So much more one sees of all that while a boss that came at its time is there. */
const BOSS = 1.25;
/** And our ship is so much of the screen further down then, away from the bars at the top. */
const BELOW = 0.05;
/** At least so many pixels for one unit on foot, at a gun and at the helm. On a phone that is more than fits, and the ship's ends can be off the screen. */
const LEAST = 12, LEAST_FIGHT = 2.6, LEAST_HELM = 1;
/** From a gun, one sees at least so many units from top to bottom, or the end of its range would be off the screen when it points straight away from the ship. */
const AIMS = 206;
/** At all guns and the cannon, the mouse wheel shows so many times as much at most, and at least such a part of it, and how much one pixel of scrolling changes that. */
const ZOOM = { most: 2.5, least: 0.5, pixel: 0.0015 };
/** How far, in radians, a gun at the side still has to turn when it begins to slow down, so that it comes to rest where the mouse is. If it turns faster, it needs more: `TURN` in live/guns.blood. */
const EASY = 0.2;
/** With keys, a gun begins at this part of its speed, and is at all of it after so long, in milliseconds: a tap is for a little. */
const NUDGE = 0.4, NUDGED = 250;
const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
/** How many moments everything goes on before the ending covers it. */
const ENDING = 40;
/** How long E still waits for something to come near, in milliseconds. */
const WAIT = 300;
/** So long, what is over in a moment is still said, in milliseconds. On a bad connection, something shorter could get lost. */
const SAID = 220;
/** So long after the cards are gone, in milliseconds, a number at a gun was still meant for them. */
const LATE = 700;

export function hold(main, room, { leave }) {
  const canvas = el("canvas", { tabIndex: 0, ariaLabel: "The ship. Run with WASD or the arrow keys, and press E to use what is near: once to begin, and once more to stop. With a fire extinguisher, the left mouse button sprays, and with a crate, it throws. Three cards come out of a crate: 1, 2 and 3 pick one. At a gun at the side, 1 to 4 choose what it is, and it can't shoot for a moment then. The mouse wheel zooms at all guns. M opens the map. At the helm, X turns the autobrake on and off, Space throws the ship aside, and a click on the map opens a wormhole, for a pilot who has learned that. Escape leaves where you are, and then opens the menu." });
  // Only what no sign on the floor can say, and only until it was done once.
  const hints = { run: "Run with WASD, M for the map", steer: "W and S for speed, A and D to turn, X for the autobrake, E or Esc to leave", gun: "Hold left click to shoot, until it is too hot", cannon: "Click for one shot, hold for more. While it loads, press R in the bright part", fire: "Fire! Get an extinguisher", spray: "Hold left click to spray foam, E to put it down", rail: "Hold to charge, let go to shoot", crate: "A crate is in the airlock. Carry it to a station", throw: "Click to throw it, E to put it down", dash: "Click for the afterburner", step: "Space throws the ship aside, to where the mouse is, or with A or D", jump: "M, and click where the wormhole should go", swap: "1 to 4 change the gun, but then it can't shoot for a moment", zoom: "The mouse wheel shows more, or less", power: "W and S choose, A and D move the power", dark: "Something is off. Move the power in the engine room", blocked: "It burns. Get an extinguisher", refill: "Empty. Put it back in the rack", ticks: "Ticks on the hull! Only flames get them off" };
  const toDo = new Set([...Object.keys(hints), "drop"]);
  const hint = el("p", { class: "hint gone" });
  const mapButton = el("button", { class: "map", ariaPressed: "false", onclick: () => openMap() }, "Map");
  main.append(canvas, el("button", { class: "leave", onclick: () => pause.open() }, "Menu"), mapButton, hint);
  /** How it ended, once it has. The pictures have to be here by then. */
  let end = null;
  prepare();
  paintStorm();
  canvas.focus({ preventScroll: true });
  const c = canvas.getContext("2d");

  /** What all the files that draw go by: the size of the page, how many of its pixels are a unit, where the ship's corner is on it, and how far the ship leans. `base` is how large a unit is on foot, and `wide` at a gun. */
  const view = { c, width: 0, height: 0, scale: 1, base: 1, wide: 1, left: 0, top: 0, lean: 0, you: 0, space: null, onScreen, aboard };
  /** How loud something is for us, and from which side it comes. `far` is where one doesn't hear it any more. */
  const from = ({ x, y }, far) => (me ? [Math.max(0, 1 - Math.hypot(me.x - x, me.y - y) / far) ** 1.5, (x - me.x) / 20] : [0, 0]);
  /** The nearest of them, as loud as it is for us. */
  const nearestOf = (all, far) => all.map((one) => from(one, far)).reduce((a, b) => (b[0] > a[0] ? b : a), [0, 0]);
  let me = null, mates = [], dealtAt = -Infinity;
  const paint = brush(c), sounds = { play, from }, top = clock(main), tally = score(main), foes = bosses(main, view, paint), pests = swarm(view, paint), bend = holes(view), finds = scrap(view, main, { onlevel: () => play(built, 0.7, 0) }), drums = boosts(view, main, { ontake: (one) => play(lift, 0.9, from(one, 60)[1]) }), blaze = fires(c), harm = damage(c), arms = armory(view, paint, sounds), deck = hull(view, paint, sounds), crew = mechs(view, sounds), hands = cargo(view, { drawRing, drawSign }, deck), might = powers(view), skills = helm(view, { drawSign }), treasure = relics(view, main, { drawRing, onfound: () => play(built, 1) }), chartRoom = chart(view, paint), makes = swap(main), switches = power(main, room, c);

  /** The cards from a crate. */
  const deal = cards(main, room, { onopen: () => play(cardsOut, 0.9), onchoose: () => play(built, 1) });

  /** The only way out of the game. Nothing that was held goes on behind it. */
  const pause = menu(main, { onopen: letGo, onclose: () => canvas.focus({ preventScroll: true }), onexit: leave });

  // ---- Pushing ----

  // E uses whatever is near (`offer`), and pressed again, it stops. Nobody has to hold it down. On a touch screen, there is a stick, and one button that does the same.
  // `job` is what we are at, until it is done or we leave. What E took stays in our hands (`isGripped`) until E lets go or it is lost: `gripAt` is when we last had it. Left click grabs while it is down.
  const held = new Set();
  let mouse = null, myGun = null, isClicked = false, isGripped = false, gripAt = 0, takenAt = 0, isMapOpen = false;
  // With an extinguisher in our hands (`can`), we look to where the mouse is (`pointer`), and left click sprays there. On a phone, it is the button, and foam goes to the nearest fire, or else to where we ran last (`facing`).
  let can = null, isSpraying = false, isThrown = false, pointer = null, facing = 0;
  let job = null, offer = null;
  function openMap(isOpen = !isMapOpen) {
    isMapOpen = isOpen;
    mapButton.ariaPressed = String(isOpen);
    canvas.focus({ preventScroll: true });
  }
  function use(kind) {
    if (kind === "throw") fling();
    else if (kind === "drop" && me?.load) say(PUT_DOWN);
    else if (kind === "dash") return;
    else if (kind === "take" || kind === "drop") [isGripped, gripAt, takenAt] = [kind === "take", performance.now(), performance.now()];
    else if (kind === "spray") isSpraying = true;
    else if (!job) job = { kind, at: performance.now() };
  }
  const thumb = thumbs(main, {
    onuse(kind) {
      isTrigger = kind === "shoot";
      if (isTrigger) shoot();
      use(kind);
    },
    onleave: () => (job || (!can && !me?.load) ? (job = null) : use("drop")),
    onreload: () => (myGun === CANNON ? reload() : sidestep()),
    onbrake: brake,
  });
  /** At the cannon, each press is one shot, however short it is, and also when the last one was only just now: it shoots until so many are left. `isTrigger` is whether the button of a phone was pressed as the trigger, and not to get there. */
  let shootTo = null, isTrigger = false;
  function shoot() {
    const shots = room.space?.cannon.shots ?? 0;
    if (myGun === CANNON && shots) shootTo = Math.max(0, Math.min(shootTo ?? shots, shots) - 1);
  }
  /** What `pick` says next. It is said for a moment, so that it can't get lost between two. */
  let wish = 0, wishedAt = 0;
  /** What the push says meanwhile, for the wormhole, or null. */
  let wishAt = null;
  function say(pick, at = null) {
    [wish, wishedAt, wishAt] = [pick, performance.now(), at];
    isGripped = false;
  }
  function reload() {
    if (myGun !== CANNON) return;
    shootTo = null;
    say(RELOAD);
  }
  /** Whether we steer, and the last sidestep went to the left. */
  const isSteering = () => lastPost === "steer" && job !== null;
  let wasLeft = false;
  /** Throws the ship aside: with A or D or the stick to that side, else to where the mouse is, and else to the other side than the last time. The bow is on the right of the screen, so left is up. */
  function sidestep() {
    if (!isSteering() || !room.space?.helm.steps) return;
    const turns = (held.has("KeyD") || held.has("ArrowRight") ? 1 : 0) - (held.has("KeyA") || held.has("ArrowLeft") ? 1 : 0) || (thumb.isTouch ? thumb.y : 0), [, middle] = onScreen(WIDE / 2, DEEP / 2);
    wasLeft = turns ? turns < 0 : !thumb.isTouch && mouse ? mouse[1] < middle : !wasLeft;
    toDo.delete("step");
    say(pickOfStep(wasLeft));
  }
  /** Turns the autobrake on or off. With it, the ship comes to rest whenever nobody pushes it ahead or back. */
  function brake() {
    if (isSteering() && room.space) say(pickOfBrake(!room.space.helm.isAuto));
  }
  /** Where the wormhole would go now: on the map, for whoever steers and can open one. */
  function target() {
    const at = isMapOpen && isSteering() && hasJump(room.space) && (!thumb.isTouch || isAiming) && pointer ? chartRoom.placeAt(pointer) : null;
    // The way back goes to one place, wherever one points.
    return at && calmAt(room.space.helm.again > 0 && room.space.helm.night < 1 ? room.space.helm.back : at, room.space.storm);
  }
  function jump() {
    const to = target();
    if (!to || !canJump(room.space)) return;
    const { pick, x, y } = pushOfJump(to);
    toDo.delete("jump");
    say(pick, [x, y]);
    openMap(false);
  }
  /** Whether a finger is on the map, to choose a place there. It counts when the finger goes up. */
  let isAiming = false;
  /** Which way the mouse is from us, or null without one. */
  const wayToMouse = () => (!thumb.isTouch && pointer && me ? Math.atan2((pointer[1] - view.top) / view.scale - me.y, (pointer[0] - view.left) / view.scale - me.x) : null);
  /** Which way a crate would go: to the mouse, and with a finger, to whoever or whatever station is about where we run. */
  function wayToThrow() {
    const mouseWay = wayToMouse();
    if (mouseWay !== null) return mouseWay;
    const off = ({ x, y }) => Math.abs(turn(0, Math.atan2(y - me.y, x - me.x) - facing, 1)), far = ({ x, y }) => Math.hypot(x - me.x, y - me.y);
    const to = [...mates, ...DROPS].filter((one) => off(one) < 0.5 && far(one) < 20 && isOpen(me, one)).sort((a, b) => off(a) - off(b))[0];
    return to ? Math.atan2(to.y - me.y, to.x - me.x) : facing;
  }
  /** A way as one of so many steps around, from 0. */
  const stepOf = (way, steps) => ((Math.round((way / (Math.PI * 2)) * steps) % steps) + steps) % steps;
  /** One of the `WAYS`, as `pick` says it. */
  const pickOf = (way) => stepOf(way, WAYS) + 1;
  function fling() {
    if (!me?.load) return;
    toDo.delete("throw");
    say(pickOf(wayToThrow()));
  }
  /** Whether a key walks away from where we are, because nothing there needs it: from the wall that a gun is at, up or down from the cannon, and anywhere from the repair station. */
  const isAway = ([aside, down]) => job?.kind !== "power" && (job?.kind === "repair" ? aside !== 0 || down !== 0 : down !== 0 && (myGun === CANNON || (myGun && down > 0 === myGun.isUpper)));
  /** Where whoever is at the cannon wants it to point, which takes it a while. */
  let cannonWay = null;
  /** Since when keys turn our gun, and which way. */
  let nudgedAt = 0, nudge = 0;
  function push() {
    let x = 0, y = 0;
    for (const code of held) {
      x += KEYS[code][0];
      y += KEYS[code][1];
    }
    // At the helm, the bow is on the right of the screen, and goes where the thumb goes: up and down turn the ship, right is faster and left is slower.
    if (thumb.isTouch && !held.size) [x, y] = lastPost === "steer" ? [thumb.y, -thumb.x] : [thumb.x, thumb.y];
    /** Which way a finger or the mouse says to point, from the middle of a gun, or null. */
    const wayFrom = (gun) => (thumb.isTouch ? (thumb.x || thumb.y ? [thumb.x, thumb.y] : null) : mouse ? [(mouse[0] - view.left) / view.scale - gun.x, (mouse[1] - view.top) / view.scale - gun.y] : null);
    if (myGun && !held.size && room.space) {
      const to = wayFrom(myGun);
      x = y = 0;
      if (myGun === CANNON) {
        // All the way around, on the shorter side
        cannonWay = to && Math.atan2(to[1], to[0]);
        if (to) x = turn(0, cannonWay - room.space.cannon.aim, 1) / Math.max(0.05, room.space.cannon.turns * 1.3);
      } else if (to) {
        // With the mouse over the ship, the gun lies flat along the hull, on that side.
        const side = myGun.isUpper ? 1 : -1;
        x = (side * (Math.atan2(-side * Math.max(0, -side * to[1]), to[0]) - room.space.guns[GUNS.indexOf(myGun)].aim)) / EASY;
      }
    } else cannonWay = null;
    const side = myGun && myGun !== CANNON && held.size ? x : 0;
    if (side !== nudge) [nudge, nudgedAt] = [side, performance.now()];
    if (side) x *= Math.min(1, NUDGE + ((1 - NUDGE) * (performance.now() - nudgedAt)) / NUDGED);
    // At the console, the keys choose.
    if (switches.isOpen) x = y = 0;
    if (x || y) facing = Math.atan2(y, x);
    if (thumb.isTouch && !thumb.isDown) isSpraying = false;
    if (myGun !== CANNON || !(room.space?.cannon.shots > shootTo)) shootTo = null;
    const pick = pickNow();
    if (wishAt && pick === wish) [x, y] = wishAt;
    room.push(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)), isClicked || isGripped || shootTo !== null || Boolean((myGun || lastPost === "steer") && job && thumb.isDown && (isTrigger || myGun !== CANNON)), job !== null, pick);
  }
  /** Everything that is said with `pick`: our vote, which way we spray or look with an extinguisher, and what we wished for a moment ago. */
  function pickNow() {
    if (deal.isOpen) return deal.vote;
    if (isSpraying && can && !job) return sprayWay();
    if (makes.pick) return makes.pick;
    if (switches.pick) return switches.pick;
    if (performance.now() - wishedAt < SAID) return wish;
    const way = can && !job ? wayToMouse() : null;
    return way === null ? 0 : LOOK + stepOf(way, LOOKS);
  }
  /** Which way we spray, as `pick` in live/space.blood says it. */
  function sprayWay() {
    let way = wayToMouse();
    if (way === null) {
      way = facing;
      const far = (fire) => Math.hypot(fire.x - me.x, fire.y - me.y), fire = room.space.fires.filter((fire) => far(fire) < SPRAY_REACH && isOpen(me, fire)).sort((a, b) => far(a) - far(b))[0];
      if (fire) way = Math.atan2(fire.y - me.y, fire.x - me.x);
    }
    return pickOf(way);
  }
  function letGo() {
    held.clear();
    isClicked = thumb.isDown = isSpraying = false;
    thumb.release();
  }
  /** Esc goes one step back: out of the menu, the map, or the post we are at. With none of them left, it opens the menu. */
  function back() {
    if (pause.isOpen) pause.close();
    else if (isMapOpen) openMap(false);
    else if (job) job = null;
    else if (!end) pause.open();
  }
  const listeners = new AbortController(), listen = (target, type, listener) => target.addEventListener(type, listener, { signal: listeners.signal });
  listen(window, "keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === "Escape") {
      event.preventDefault();
      // Held down, it must not go through all of them at once.
      return void (event.repeat || back());
    }
    // The keys are for the menu then.
    if (pause.isOpen) return;
    if (event.code in KEYS || event.code === "KeyE") thumb.isTouch = false;
    if (event.code in KEYS) {
      held.add(event.code);
      if (!event.repeat) switches.press(KEYS[event.code]);
      if (!event.repeat && isAway(KEYS[event.code])) job = null;
      // Until it moves again.
      mouse = null;
    } else if (event.code === "KeyE") {
      if (event.repeat) return;
      if (job) job = null;
      // With nothing there yet, hands still wait a moment for something.
      else use(offer?.kind ?? "take");
    } else if (deal.isOpen && /^(Digit|Numpad)[1-3]$/.test(event.code)) deal.pick(Number(event.code.at(-1)));
    else if (myGun && myGun !== CANNON && /^(Digit|Numpad)[1-4]$/.test(event.code)) {
      // A late vote is not for the gun.
      if (!event.repeat && performance.now() - dealtAt > LATE) makes.choose(Number(event.code.at(-1)));
    }
    else if (event.code === "KeyM") event.repeat || openMap();
    else if (event.code === "KeyR" && myGun === CANNON) reload();
    else if (event.code === "KeyX" && isSteering()) event.repeat || brake();
    // Everywhere else it does nothing, and must not press a button of the page either.
    else if (event.code === "Space") event.repeat || (switches.isOpen ? switches.overcharge() : sidestep());
    else return;
    event.preventDefault();
  });
  listen(window, "keyup", (event) => held.delete(event.code));
  // Keys that go up while another window has them are never heard of.
  listen(window, "blur", letGo);
  /** A second mouse button comes as a move, so every event says anew whether the left one is down. */
  function click({ buttons }) {
    const isDown = (buttons & 1) === 1;
    // What E took stays in our hands while we spray with it.
    if (isDown && !isClicked && isGripped && can) return void (isSpraying = true);
    if (isSpraying) {
      if (!isDown) isSpraying = false;
      return;
    }
    // With a crate on our shoulder, a click throws it. Until the button is up again, it does nothing more.
    if (isDown && !isClicked && me?.load) return void (isThrown || ((isThrown = true), fling()));
    if (!isDown) isThrown = false;
    if (isThrown) return;
    // Letting go of the button lets go of what we carry, whatever E did before.
    if (isDown && !isClicked) {
      isGripped = false;
      shoot();
    }
    isClicked = isDown;
  }
  main.addEventListener("wheel", (event) => {
    if (!myGun || !job || event.ctrlKey || isMapOpen || pause.isOpen || deal.isOpen) return;
    event.preventDefault();
    // Some mice count in lines, and not in pixels.
    zoom = Math.max(ZOOM.least, Math.min(ZOOM.most, zoom * Math.exp(event.deltaY * (event.deltaMode ? 33 : 1) * ZOOM.pixel)));
    toDo.delete("zoom");
  }, { signal: listeners.signal, passive: false });
  listen(canvas, "contextmenu", (event) => event.preventDefault());
  listen(canvas, "pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    thumb.isTouch = event.pointerType !== "mouse";
    // On the map, whoever steers points with the wormhole, and does nothing else.
    if (isMapOpen && isSteering() && hasJump(room.space) && chartRoom.placeAt([event.offsetX, event.offsetY])) {
      pointer = [event.offsetX, event.offsetY];
      if (thumb.isTouch) isAiming = true;
      else if (event.button === 0) jump();
      return;
    }
    if (thumb.isTouch) return thumb.press(event);
    pointer = [event.offsetX, event.offsetY];
    click(event);
  });
  listen(canvas, "pointermove", (event) => {
    if (isAiming) return void (pointer = [event.offsetX, event.offsetY]);
    if (event.pointerType !== "mouse") return thumb.move(event);
    if (target() && !isClicked) return void (mouse = pointer = [event.offsetX, event.offsetY]);
    click(event);
    mouse = pointer = [event.offsetX, event.offsetY];
  });
  for (const type of ["pointerup", "pointercancel"]) listen(canvas, type, (event) => {
    if (isAiming) {
      if (type === "pointerup") jump();
      return void (isAiming = false);
    }
    if (event.pointerType === "mouse") click(event);
    else thumb.release(event);
  });

  // ---- The camera ----

  /** Which post we were at in the last frame, and whether we had something in our hands. */
  let lastPost = null, lastHeld = 0;
  let last = 0, frame = 0, isPlaced = false, isResized = true;
  const sizes = new ResizeObserver(() => (isResized = true));
  sizes.observe(main);
  deck.onload(() => (isResized = true));
  /** The springs of the camera at the helm, and how much of them counts. */
  const camera = springs();
  let steers = 0;
  /** How many times as much one sees at the guns, as the mouse wheel says. It stays for the next gun. */
  let zoom = 1;
  /** How the ship flew before the sidestep that goes on, or as it does now. */
  let flown = null;
  /** How much of the room of the cannon one sees, and how much of its roof, both up to 1. */
  let loft = 0, roof = 0;
  const fit = ([wide, deep]) => Math.min(view.width / wide, view.height / deep);
  // Only just before a frame is drawn, because a canvas is empty after it gets a new size.
  function resize() {
    isResized = isPlaced = false;
    [view.width, view.height] = [main.clientWidth, main.clientHeight];
    [canvas.width, canvas.height] = [view.width, view.height].map((pixels) => Math.round(pixels * devicePixelRatio));
    view.wide = Math.max(LEAST_FIGHT, fit(FIGHT));
    view.base = view.scale = Math.max(fit(AROUND), LEAST);
    deck.resize();
    crew.resize();
  }
  /** Moves it to where it should be now: at a post and at the end, the ship is in the middle, and on foot, we are, but not further than the edge of the deck. It takes as long on every screen. */
  function moveCamera(ship, isHelm, isWide, seconds) {
    const part = isPlaced ? 1 - Math.exp(-7 * seconds) : 1, { width, height } = view;
    // One of the large ones is there: a step back, to have all of it on the screen.
    const isBoss = Boolean(room.space?.bosses.some(({ isTimed, hull }) => isTimed && hull > 0)), far = isBoss ? Math.max(LEAST_FIGHT, view.wide / BOSS) : view.wide;
    view.scale += ((isHelm ? Math.max(LEAST_HELM, far / spread(ship)) : isWide ? Math.max(LEAST_HELM, Math.min(far, Math.max(LEAST_FIGHT, height / AIMS)) / (myGun ? zoom : 1)) : view.base) - view.scale) * part;
    steers += ((isHelm ? 1 : 0) - steers) * part;
    const { scale } = view, middle = (size, long) => (size - long * scale) / 2;
    const place = (size, from, to, at) => ((to - from) * scale <= size + 1 ? (size - (to - from) * scale) / 2 - from * scale : Math.min(-from * scale, Math.max(size - to * scale, size / 2 - at * scale)));
    const to = isHelm || isWide ? [middle(width, WIDE), middle(height, DEEP) + (isBoss ? height * BELOW : 0)] : [place(width, DECK.left, DECK.right, me?.x ?? WIDE / 2), place(height, DECK.top, DECK.bottom, me?.y ?? DEEP / 2)];
    view.left += (to[0] - view.left) * part;
    view.top += (to[1] - view.top) * part;
    // Who is upstairs sees the room there, and from outside, the turret has its roof on.
    loft += ((me?.isUp && !isWide ? 1 : 0) - loft) * (isPlaced ? 1 - Math.exp(-9 * seconds) : 1);
    roof += ((isHelm || isWide ? 1 : me?.isUp ? 0.28 : 0.1) - roof) * part;
    isPlaced = Boolean(me);
  }

  /** Where a place on the deck is on the screen, in pixels of the page. The ship leans around its middle. */
  function onScreen(x, y) {
    const [dx, dy, sin, cos] = [x - WIDE / 2, y - DEEP / 2, Math.sin(view.lean), Math.cos(view.lean)];
    return [view.left + (WIDE / 2 + dx * cos - dy * sin) * view.scale, view.top + (DEEP / 2 + dx * sin + dy * cos) * view.scale];
  }

  /** From here on, draw in units of the deck. */
  function aboard() {
    const unit = devicePixelRatio * view.scale, [x, y] = onScreen(0, 0), [sin, cos] = [Math.sin(view.lean), Math.cos(view.lean)];
    c.setTransform(unit * cos, unit * sin, -unit * sin, unit * cos, x * devicePixelRatio, y * devicePixelRatio);
  }

  // ---- What just happened ----

  /** What we saw last, to know what is new, when the last blast of a wreck was, and when we last heard a bite and a piece of scrap. */
  let seen = null, wreckAt = 0, bittenAt = 0, clinkedAt = 0, shotAt = 0, sparkAt = 0;
  function notice(space, now) {
    const old = seen;
    seen = space;
    // A new run, or the first look at this one
    if (!old || space.seconds < old.seconds) return;
    const ids = (all) => new Set(all.map(({ id }) => id)), shells = ids(space.shells), small = ids(space.swarm), before = ids(old.shells), gone = old.shells.filter(({ id }) => !shells.has(id));
    const spots = gone.filter(({ ours }) => !ours).map((one) => [one, landingOf(one)]).filter(([, at]) => at);
    // The shields stopped them, or they go off on the hull. What burns and breaks flies off, away from the ship, and the ship gets a knock the other way.
    for (const [one, [x, y]] of spots) if (space.fit.up < old.fit.up) {
      deck.strike(one, now);
      play(stopped, 0.8, from(one, 60)[1]);
    } else if (space.hull < old.hull) {
      const way = y < DEEP / 2 ? -Math.PI / 2 : Math.PI / 2;
      harm.blast({ x, y, at: now, size: 6, way, isHull: true });
      harm.knock(-way, 1, now);
      play(hit, 0.7, from({ x, y }, 60)[1]);
    }
    // One of the small ones has bitten, or put its drill into the hull: a flash, but no blow.
    const isBiting = ({ breed, isDigesting, isHolding }) => isDigesting || (breed === TICK && isHolding);
    const digested = new Set(old.swarm.filter(isBiting).map(({ id }) => id));
    for (const one of space.swarm) if (isBiting(one) && !digested.has(one.id)) {
      harm.blast({ x: one.x, y: one.y, at: now, size: 1.8 });
      if (now - bittenAt > 180) play(hit, 0.3 * from(one, 70)[0], from(one, 70)[1]);
      bittenAt = Math.max(bittenAt, now - bittenAt > 180 ? now : 0);
    }
    // A mine that is gone right at the hull went off there.
    const isAtHull = ({ x, y }) => x > -45 && x < 115 && Math.abs(y - DEEP / 2) < 30;
    for (const one of old.swarm) if (!small.has(one.id) && Math.abs(one.x - WIDE / 2) < 250) {
      const isHull = one.breed === MINE && space.hull < old.hull - 20 && isAtHull(one), way = one.y < DEEP / 2 ? -Math.PI / 2 : Math.PI / 2;
      harm.blast({ x: one.x, y: one.y, at: now, size: blastOf(one), way: isHull ? way : null, isHull });
      if (isHull) harm.knock(-way, 1, now);
      if (one.breed !== TICK) play(hit, (isHull ? 0.7 : 0.35) * from(one, 120)[0], from(one, 60)[1]);
    }
    // Scrap that comes on board clinks.
    const pieces = ids(space.scraps);
    if (space.scrap > old.scrap && now - clinkedAt > 90) {
      const one = old.scraps.find(({ id }) => !pieces.has(id));
      if (one) play(take, 0.35, from(one, 60)[1]);
      clinkedAt = now;
    }
    for (const one of space.shells) if (one.ours && !before.has(one.id)) {
      if (!one.isBig) {
        // At its fastest, a Gatling is louder than one can count.
        if (now - shotAt > 55) play(shot, ...from(one, LOUD.gun));
        shotAt = now - shotAt > 55 ? now : shotAt;
      } else {
        play(boom, ...from(CANNON, LOUD.gun * 3));
        arms.cannonShot(now);
        harm.knock(space.cannon.aim + Math.PI, 0.5, now);
      }
    }
    // Our rounds that are gone before their time have hit.
    for (const one of gone) if (one.ours && !one.isBig && one.left > 0.12) harm.blast({ x: one.x + one.vx * 0.03, y: one.y + one.vy * 0.03, at: now, size: 1.6, way: Math.atan2(-one.vy, -one.vx) });
    const sparks = space.sparks.filter(({ time }) => time > sparkAt);
    for (const { time } of sparks) sparkAt = Math.max(sparkAt, time);
    arms.notice(sparks, now);
    if (space.holes.length > old.holes.length) play(opens, ...from(space.holes.at(-1), LOUD.gun * 6));
    for (const { kind, x, y, size } of sparks) {
      if (kind === BLAST) harm.blast({ x, y, at: now, size });
      if (kind === COLLAPSE) {
        for (const part of [1, 0.55]) harm.blast({ x, y, at: now + 90 * (1 - part), size: size * part });
        harm.knock(Math.atan2(DEEP / 2 - y, WIDE / 2 - x), 1.6, now);
      }
      if (kind === COLLAPSE || (kind === BLAST && size > 8)) play(kind === COLLAPSE ? collapse : blast, ...from({ x, y }, LOUD.gun * (kind === COLLAPSE ? 6 : 4)));
    }
    // The shot of a rail gun goes on through everything, so the flash is where it passed the middle of one.
    for (const { kind, age, x, y, toX, toY } of space.sparks) if (kind === BEAM && age < 0.12) for (const one of space.bosses) {
      if (!old.bosses.some(({ id, hull }) => id === one.id && hull > one.hull)) continue;
      const long = Math.hypot(toX - x, toY - y), far = ((one.x - x) * (toX - x) + (one.y - y) * (toY - y)) / long;
      harm.blast({ x: x + ((toX - x) / long) * far, y: y + ((toY - y) / long) * far, at: now, size: 7 });
    }
    foes.notice(old, space, harm, now);
    if (space.power.dark > old.power.dark) {
      switches.pulsed(now);
      harm.knock(0, 0.5, now);
      play(unplug, 1);
    }
    // Someone moves power, or overcharges it.
    if (space.power.systems.some(({ set }, i) => set !== old.power.systems[i].set) && space.power.dark <= old.power.dark) play(tick, from(POWER, HEARS.engine)[0]);
    if (space.power.over > old.power.over) play(lift, 0.9);
    drums.notice(old, space, now);
    if (space.made !== old.made) deck.openHatch(now);
    if (space.waves !== old.waves) {
      might.wave(now);
      play(wave, 0.9);
    }
    if (isDashing(space.fit) && !isDashing(old.fit)) play(boom, 0.5);
    if (space.helm.step > old.helm.step) play(jet, 0.9);
    if (space.helm.isAuto !== old.helm.isAuto) play(tick, ...from(SEAT, HEARS.engine));
    if (space.helm.opens > 0 && !old.helm.opens) play(opens, 0.8);
    if (!space.helm.opens && old.helm.opens > 0) play(wave, 0.9);
    // Whichever is lost goes up in flames.
    const wrecks = space.bosses.filter(({ hull }) => hull === 0).flatMap((one) => (one.kind === "leviathan" ? [one, one, one] : [one])).map(burningAt).map(([x, y]) => ({ x, y, wide: 4, deep: 4 }));
    if (space.hull === 0 && space.over < 80) wrecks.push({ x: WIDE / 2, y: DEEP / 2, wide: WIDE + 30, deep: DEEP });
    if (wrecks.length && now - wreckAt > 55 && harm.count < 26) {
      wreckAt = now;
      for (const { x, y, wide, deep } of wrecks) harm.blast({ x: x + (Math.random() - 0.5) * wide, y: y + (Math.random() - 0.5) * deep, at: now + Math.random() * 120, size: 3 + 6 * Math.random() ** 2 });
    }
  }

  // ---- Each frame ----

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (isResized) resize();
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    push();
    const all = room.draw(now), space = (view.space = room.space), near = (one, to, far) => Math.hypot(one.x - to.x, one.y - to.y) < far;
    view.you = room.you;
    me = all.find((one) => one.id === room.you) ?? null;
    const people = all.filter((one) => one.id < SHIP), loose = all.filter((one) => one.id >= CAN), ship = all.find((one) => one.id === SHIP);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    if (!ship || !space) return;
    // As in `worker_at` in live/space.blood, and `cannoneer` in live/cannon.blood.
    const at = (post, isUp = false) => people.find((one) => one.work && one.isUp === isUp && one.breath >= 0 && near(one, post, SEAT_REACH));
    const pilot = at(SEAT), mender = at(REPAIR), stoker = at(POWER), cannoneer = at(CANNON, true), gunners = GUNS.map((gun) => at(gun.stand));
    const heldBy = (one) => (one.load ? loose.filter(({ id }) => id === CRATE + one.load - 1) : one.can ? loose.filter(({ id }) => id === CAN + one.can - 1) : []);
    /** The extinguisher that someone wants to spray with, and which way. As in `Space.spray` in live/fire.blood. */
    const nozzleOf = (one) => {
      if (one.work || one.pick < 1 || one.pick > WAYS) return null;
      const it = heldBy(one).find(isCan);
      return it ? { it, way: ((one.pick - 1) / WAYS) * Math.PI * 2, isFull: it.breath > 0 } : null;
    };
    /** The extinguisher that someone points somewhere, whether they spray or not, and which way. Our own goes by the mouse itself, which is sooner and finer than what `pick` says. */
    const aimOf = (one) => {
      const nozzle = nozzleOf(one), it = nozzle?.it ?? (one.work ? null : heldBy(one).find(isCan));
      if (!it) return null;
      const way = (one === me ? wayToMouse() : null) ?? nozzle?.way ?? (one.pick >= LOOK && one.pick < LOOK + LOOKS ? ((one.pick - LOOK) / LOOKS) * Math.PI * 2 : null);
      return way === null ? null : { it, way };
    };
    /** Where there is something to do, and who does it already. */
    const posts = [{ kind: "steer", stand: SEAT, by: pilot }, { kind: "repair", stand: REPAIR, by: mender }, { kind: "power", stand: POWER, by: stoker }, { kind: "cannon", stand: CANNON.stand, by: cannoneer, isUp: true }, ...GUNS.map((gun, i) => ({ kind: "gun", stand: gun.stand, by: gunners[i] }))].map((one) => ({ isUp: false, ...one, x: one.stand.x, y: one.stand.y, isBurning: !one.isUp && isBurning(space.fires, one.stand) }));
    myGun = me && (me === cannoneer ? CANNON : (GUNS[gunners.indexOf(me)] ?? null));
    const isHelm = Boolean(me && me === pilot) && !space.over;
    // The camera knows nothing of the sidestep, or it would zoom out and swing the other way. `skills` moves the ship on the screen instead.
    if (!space.helm.step || !flown) flown = ship;
    const course = { ...ship, vx: flown.vx, vy: flown.vy };
    moveCamera(course, isHelm, Boolean(myGun) || space.over > 0, seconds);
    notice(space, now);
    const isMending = Boolean(mender) && !space.over && space.hull < space.fit.mostHull;
    top.update(space, isMending);
    tally.update(space, now);
    foes.update(space);
    accompany(space);
    finds.update(space);
    drums.update(space, now);
    treasure.update(space, now, isMapOpen);
    makes.update(space, job && !space.over ? (space.guns[GUNS.indexOf(myGun)] ?? null) : null);
    if (deal.isOpen) dealtAt = now;
    switches.update(space, Boolean(me) && me === stoker && job?.kind === "power" && !space.over);
    mates = people.filter((one) => one !== me && !one.isUp);
    deal.update(space, people);
    if (me) serve(me, { near, posts, people, loose, heldBy, space });

    // The ship swings for a moment when it is hit, and at the helm, the camera hangs on springs.
    const home = [view.left, view.top], [swingX, swingY] = harm.swing(now), hung = camera.move(course, space.heading, seconds), much = isStill() ? 0 : steers, side = Math.min(view.width, view.height), { lag } = skills.move(ship, space, seconds);
    view.left += swingX + hung.x * side * much;
    view.top += swingY + hung.y * side * much + lag * view.scale * much;
    view.lean = hung.lean * much;
    // Many large pictures get very small out here, and would flicker.
    c.imageSmoothingQuality = "high";
    drawSky(ship, space.heading, [view.left - home[0], view.top - home[1]]);
    drawSpace(ship, space, now);
    if (gapTo(space.storm, ship) >= 0) drawGlare(c, view, space, ship, now, isStill());
    deck.burn(ship, space, seconds);
    deck.drawFlames(now);
    for (const one of space.bosses) foes.drawBoss(one, now);

    aboard();
    treasure.drawTrail(space, now);
    skills.drawBelow(space, now, deck.drawHull);
    deck.drawHull(space.hull === 0 ? Math.max(0, 1 - space.over / 90) : 1);
    harm.drawMarks(now);
    const known = new Map(room.people.map((one) => [one.id, one])), inHands = new Set(people.flatMap(heldBy));
    crew.forget((id) => known.has(id));
    for (const one of all) one.isSomeone = one.id < SHIP;
    for (const one of loose) one.isFree = !inHands.has(one) && !(isCrate(one) && one.load);
    deck.moveDoors([...people, ...loose], now, seconds);
    deck.drawDoors();
    deck.drawReactors(ship, now, seconds);
    listenTo(people, loose, ship, heldBy, nozzleOf, space, now);
    hands.moveFoam(people, nozzleOf, now, seconds);
    blaze.drawFloor(space.fires, now);
    hands.drawRack(loose.filter(isCan), Boolean(me) && heldBy(me).some(isCan), Boolean(me) && heldBy(me).some((one) => isCan(one) && one.breath < 1), now);
    switches.drawConsole(space);
    hands.drawStations(Boolean(me) && heldBy(me).some(isCrate), now);
    deck.drawHatch(now);
    deck.drawWheel(true, ship);
    deck.drawWay();
    for (const one of posts) if (!one.by && !one.isUp && !one.isBurning) drawPost(one, offer?.at === one.stand);
    blaze.draw(({ x, y }, far) => {
      const [px, py] = onScreen(x, y), reach = far * view.scale;
      return px + reach > 0 && py + reach > 0 && px - reach < view.width && py - reach < view.height;
    });
    if (isMending) harm.drawWeld(REPAIR_DESK, now, seconds);
    if (!space.over) drawBurning(posts.filter((one) => one.isBurning), isHelm || myGun ? space.fires : [], now);
    hands.drawFloorFoam();
    for (const one of loose) if (one.isFree) drawReady(one, offer?.kind === "take" && offer.at.id === one.id);
    for (const one of loose) if (isCrate(one)) hands.moveCrate(one, people.find((who) => heldBy(who).includes(one)), crew.wayOf, now, seconds);
    if (me?.load && !thumb.isTouch && !space.still) hands.drawAim(me, landing(me, wayToThrow(), space.fit));
    for (const one of loose) isCrate(one) ? one.isFree && hands.drawCrate(one, now) : hands.drawCan(one, people.find((who) => heldBy(who).includes(one)), aimOf, seconds, now);
    /** Someone, as much as one `sees` of them. */
    const drawOne = (one, sees = 1) => {
      const thing = heldBy(one)[0], aim = aimOf(one), aimed = GUNS[gunners.indexOf(one)], ahead = (way, far) => ({ x: one.x + Math.cos(way) * far, y: one.y + Math.sin(way) * far });
      const [does, to] = one === pilot ? ["hold", WHEEL] : one === cannoneer ? ["hold", ahead(space.cannon.aim, 9)] : aimed ? ["hold", aimed] : one === mender ? ["work", REPAIR_DESK] : one === stoker ? ["work", POWER_DESK] : aim ? ["carry", ahead(aim.way, 3)] : thing ? ["carry", isCrate(thing) ? null : thing] : [];
      crew.drawRunner(one, known.get(one.id), seconds, does, to, sees);
    };
    const here = people.filter((one) => known.has(one.id));
    for (const one of here) if (!one.isUp && !isOnStairs(one)) drawOne(one);
    for (const one of loose) if (isCrate(one) && !one.isFree) hands.drawCrate(one, now);
    hands.drawFlyingFoam();
    finds.draw(space, now);
    drums.draw(space, now);
    treasure.draw(space, now);
    pests.draw(space, ship, now);
    bend(space, now);
    GUNS.forEach((gun, i) => arms.drawGun(gun, space.guns[i], arms.barrels[i], gunners[i], gunners[i] === me, seconds, now));
    // The floor above, and who is there. From below, one hardly sees them, the less the further up the stairs they are.
    if (loft > 0.01) {
      deck.drawLoft(loft);
      const post = posts.find((one) => one.isUp);
      if (!post.by && loft > 0.5) drawPost(post, offer?.at === post.stand);
    }
    for (const one of here) if (one.isUp || isOnStairs(one)) drawOne(one, one.isUp ? loft + (1 - loft) * (1 - 0.6 * Math.min(1, (STAIRS.halfway - one.x) / 3)) : 1);
    arms.drawCannon(space.cannon, { gunner: cannoneer, isMine: myGun === CANNON, wanted: cannonWay, roof }, seconds, now);
    switches.drawDark(now);
    deck.drawShield(space, now);
    treasure.drawAround(space, ship, now, seconds);
    might.draw(space, now, seconds);
    skills.drawAbove(now);
    for (const shell of space.shells) arms.drawShell(shell);
    for (const spark of space.sparks) arms.drawSpark(spark, now);
    foes.drawAttacks(space, now);
    harm.drawBlasts(now, 1.2 / view.scale);
    for (const one of here) crew.drawName(one, known.get(one.id), one.isUp === Boolean(me?.isUp) ? 1 : 0.45);
    if (offer && !thumb.isTouch && !me?.work) drawKey(offer);
    if (myGun === CANNON && !thumb.isTouch && canReload(space.cannon)) drawKey({ kind: "reload", at: { x: CANNON.x, y: CANNON.y - 14 }, isNow: isRight(space.cannon) });
    if (gapTo(space.storm, ship) < 0) drawGlare(c, view, space, ship, now, isStill());
    if (isHelm) drawDrift(ship, space.heading);
    skills.drawLight(now);
    if (!space.over) {
      if (isHelm) {
        // Below the arrows at the edge
        if (!isMapOpen) chartRoom.drawSmall(ship, space, marksOf(space), now);
        drums.drawEdges(space, now);
        if (!isMapOpen) skills.drawSigns(space, DASH_LOAD, thumb.isTouch);
      }
      if (isHelm || myGun) {
        foes.drawEdges(space, now);
        treasure.drawWords(space);
      }
      else drawAlarms(space, now);
      if (isMapOpen) chartRoom.draw(ship, space, marksOf(space), now, target());
    }
    [view.left, view.top] = home;
    if (space.over > ENDING && !end) {
      pause.close();
      main.append((end = ending({ isWon: space.hull > 0, line: verdict(space) })));
    }
  }

  /** Everything on the map but our ship and the storm. Whoever has more of it adds it here. */
  const marksOf = (space) => [...scrapMarks(space), ...bossMarks(space), ...boostMarks(space), ...relicMarks(space)];

  /** What there is to do where we are, for E and the button, and what to say about it. */
  function serve(me, { near, posts, people, loose, heldBy, space }) {
    const mine = heldBy(me), post = posts.find((one) => one.by === me)?.kind ?? null, isMoving = Math.hypot(me.vx, me.vy) > 3, now = performance.now();
    // It is on our shoulder by itself, so hands are free for the next thing.
    if (me.load && now - takenAt > SAID) isGripped = false;
    if (mine.length) gripAt = now;
    else if (now - gripAt > WAIT) isGripped = false;
    can = mine.find(isCan) ?? null;
    // What E or the button began ends by itself when we are not there any more.
    if (job) {
      if (post === job.kind) job.at = now;
      else if (post || now - job.at > WAIT) job = null;
    }
    const nearest = (all, reach) => all.filter((one) => near(me, one, reach(one))).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
    const place = nearest(posts.filter((one) => !one.by && !one.isBurning && one.isUp === me.isUp), () => SEAT_REACH), it = nearest(loose.filter((one) => !me.isUp && one.isFree !== false && !(isCrate(one) && (one.load || people.some(({ load }) => load === one.id - CRATE + 1)))), (one) => REACH + reachOf(one) + ARM);
    const isCloser = place && it && Math.hypot(it.x - me.x, it.y - me.y) < Math.hypot(place.x - me.x, place.y - me.y);
    if (space.over || me.breath < 0 || post) offer = null;
    else if (mine.length) offer = { kind: "drop", at: mine[0] };
    else if (place && !isCloser) offer = { kind: place.kind, at: place.stand };
    else offer = it ? { kind: "take", at: it } : null;
    const { canDash } = space.helm, isPilot = post === "steer" && job !== null;
    const canSpray = Boolean(can) && isGripped && !job && offer?.kind === "drop";
    thumb.show({ use: deal.isOpen ? null : canSpray ? "spray" : me.load ? "throw" : post === "steer" && job && canDash ? "dash" : myGun && job ? "shoot" : post || job ? null : offer?.kind, isOff: (canSpray && !can.breath) || (canDash && post === "steer" && space.fit.dash > 0), isPost: Boolean(job), canDrop: (Boolean(can) && isGripped && !job) || me.load > 0, hasStick: !space.over, canReload: myGun === CANNON && canReload(space.cannon), isRight: myGun === CANNON && isRight(space.cannon), canStep: isPilot && space.helm.thrusters > 0, isStepOff: !space.helm.steps, canBrake: isPilot, isAuto: space.helm.isAuto });
    const gun = space.guns[GUNS.indexOf(myGun)];
    if (isMoving) toDo.delete("run");
    if (lastPost && !post) toDo.delete(lastPost);
    lastPost = post;
    if (gun?.heat > 0.1) toDo.delete(gun.make === RAIL ? "rail" : "gun");
    if (gun?.swap) toDo.delete("swap");
    if (space.cannon.isStrong) toDo.delete("cannon");
    if (can) toDo.delete("fire");
    if (can && isSpraying) toDo.delete("spray");
    if (space.fit.dash) toDo.delete("dash");
    if (post === "power" && switches.pick) ["power", "dark"].forEach((one) => toDo.delete(one));
    if (mine.some(isCrate) || space.opened) toDo.delete("crate");
    if (lastHeld && !mine.length) toDo.delete("drop");
    lastHeld = mine.length;
    // A fire is more urgent than anything else, for whoever is not at a post. The other hints are about keys.
    const isBlocked = !can && posts.some((one) => one.isBurning && one.isUp === me.isUp && near(me, one, SEAT_REACH + 1.5));
    const hasTicks = !space.guns.some(({ make }) => make === FLAMES) && space.swarm.filter(({ breed, isHolding }) => breed === TICK && isHolding).length > 2;
    const next = space.still ? null : can && !can.breath ? "refill" : isBlocked ? "blocked" : me.load && !thumb.isTouch && toDo.has("throw") ? "throw" : post === "steer" && canDash && !thumb.isTouch && toDo.has("dash") ? "dash" : post === "steer" && !thumb.isTouch && space.helm.steps > 0 && toDo.has("step") ? "step" : post === "steer" && !thumb.isTouch && canJump(space) && toDo.has("jump") ? "jump" : !space.power.systems.every(isOn) && post !== "power" && toDo.has("dark") ? "dark" : hasTicks ? "ticks" : can && !thumb.isTouch && !post && toDo.has("spray") ? "spray" : space.fires.length && !post && toDo.has("fire") ? "fire" : !post && !toDo.has("run") && toDo.has("crate") && loose.some(isCrate) ? "crate" : gun?.make === RAIL && toDo.has("rail") ? "rail" : thumb.isTouch ? null : [post ?? "run", ...(gun ? ["swap"] : []), ...(myGun ? ["zoom"] : [])].find((one) => toDo.has(one));
    if (next && hints[next] && hints[next] !== hint.textContent) hint.textContent = hints[next];
    hint.classList.toggle("gone", !next || !hints[next] || space.over > 0);
  }

  // ---- Space ----

  /** How far the stars went by, in pixels of the screen. Counted up, because all of them would race past if the way from where the run began got larger with the zoom. */
  let sky = null;
  /** Stars go by as the ship flies, the near ones faster. */
  function drawSky(ship, heading, [dx, dy]) {
    // Turned around the middle of the screen, so there have to be stars as far as its corners.
    const ratio = devicePixelRatio, long = Math.hypot(canvas.width, canvas.height), unit = Math.sqrt(view.scale * Math.max(view.scale, view.wide)) * ratio, [sin, cos] = [Math.sin(heading), Math.cos(heading)];
    // They are far away, so they get closer together only half as much as the rest when one sees more. They go along with the camera like the rest, the deeper the less.
    // Through a wormhole, there are other stars anyway.
    if (sky && Math.hypot(ship.x - sky.shipX, ship.y - sky.shipY) > 60) [sky.shipX, sky.shipY] = [ship.x, ship.y];
    sky = sky ? { x: sky.x + (ship.x - sky.shipX) * unit, y: sky.y + (ship.y - sky.shipY) * unit, shipX: ship.x, shipY: ship.y } : { x: 0, y: 0, shipX: ship.x, shipY: ship.y };
    const [asideX, asideY] = [(dx * cos - dy * sin) * ratio, (dx * sin + dy * cos) * ratio];
    c.setTransform(1, 0, 0, 1, canvas.width / 2, canvas.height / 2);
    c.rotate(view.lean - heading);
    // The faster, the longer their trails, or one wouldn't see how fast it is.
    const wrap = (x, long) => ((x % long) + long) % long, trail = 0.03 + Math.min(Math.hypot(ship.vx, ship.vy), 150) * 0.0012;
    for (const { x, y, depth } of STARS) {
      const size = Math.max(0.9, depth * 2.4) * ratio, longX = ship.vx * depth * unit * trail, longY = ship.vy * depth * unit * trail;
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

  /** What is out there and stays where it is, in units of space, turned with the ship. Whoever has more of that draws it here. */
  function drawSpace(ship, space, now) {
    const { heading, storm } = space;
    const far = Math.max(260, (Math.hypot(view.width, view.height) / view.scale) * 0.8 + 60);
    aboard();
    c.save();
    c.translate(WIDE / 2, DEEP / 2);
    c.rotate(-heading);
    c.translate(-ship.x, -ship.y);
    drawStorm(c, storm, [ship.x - far, ship.y - far, ship.x + far, ship.y + far]);
    foes.drawPlaces(space, ship, far, now);
    c.restore();
  }

  /** At the helm: which way the ship really flies, when that isn't where the bow points. */
  function drawDrift({ vx, vy }, heading) {
    const speed = Math.hypot(vx, vy), way = Math.atan2(vy, vx) - heading + view.lean;
    if (speed < 4 || Math.abs(turn(0, way - view.lean, 1)) < 0.08) return;
    const [x, y] = onScreen(WIDE / 2, DEEP / 2), far = Math.min(view.width, view.height) * 0.36;
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    c.translate(x + Math.cos(way) * far, y + Math.sin(way) * far);
    c.rotate(way);
    c.strokeStyle = "#bfe9ff";
    c.lineCap = c.lineJoin = "round";
    c.lineWidth = 2.5;
    c.globalAlpha = Math.min(0.9, speed / 25);
    c.beginPath();
    // More of them the faster it is
    for (let i = 0; i < Math.min(4, 1 + speed / 25); i++) for (const [k, dy] of [-7, 0, 7].entries()) c[k ? "lineTo" : "moveTo"](i * 9 + (dy ? -7 : 0), dy);
    c.stroke();
    c.globalAlpha = 1;
  }

  // ---- Sounds that go on ----

  const isThrowing = ({ pick }) => pick > 0 && pick <= WAYS;
  const heard = { hands: new Map(), sprays: new Map() };
  /** What hands take and let go, and what goes on and on. */
  function listenTo(people, loose, ship, heldBy, nozzleOf, space, now) {
    for (const one of people) {
      // It flies off when it is thrown, and else it is put down.
      const isFull = heldBy(one).length > 0, state = heard.hands.get(one.id) ?? { isFull, at: now };
      heard.hands.set(one.id, state);
      if (state.isFull === isFull || now - state.at < 250) continue;
      play(isFull ? take : isThrowing(one) ? toss : drop, ...from(one, HEARS.hands), isFull && heldBy(one).some(isCan));
      Object.assign(state, { isFull, at: now });
    }
    // The valve opens, and when it runs empty, it spits. Whoever still tries only hears it click.
    for (const one of people) {
      const nozzle = nozzleOf(one), is = nozzle ? (nozzle.isFull ? "full" : "empty") : null, was = heard.sprays.get(one.id) ?? null;
      if (is === was) continue;
      if (is === "full") play(burst, ...from(one, HEARS.trouble));
      else if (is === "empty") play(dry, ...from(one, HEARS.trouble), was === "full");
      heard.sprays.set(one.id, is);
    }
    for (const id of heard.hands.keys()) if (!people.some((one) => one.id === id)) heard.hands.delete(id);
    if (space.over) return keep({});
    const spraying = people.map((one) => [one, nozzleOf(one)]).filter(([, nozzle]) => nozzle?.isFull).map(([one, { it }]) => [...from(one, HEARS.trouble), 0.85 + 0.25 * it.breath]).sort((a, b) => b[0] - a[0])[0];
    // Of all rail guns that charge, the one that is the loudest for us
    const charging = arms.barrels.map(({ charge }, i) => [charge, ...from(GUNS[i], LOUD.charge)]).filter(([part]) => part > 0).sort((a, b) => b[1] - a[1])[0];
    const filling = loose.find((one) => isCan(one) && isFilling(one)), gap = gapTo(space.storm, ship), { burns, heat } = deck;
    // Through the steel, the engines are heard all over the ship, louder and clearer near the stern. Whoever steers hears them as from outside. The third number is how clear, in cents.
    const close = Math.max(me && near(me, SEAT) && me.work ? 0.7 : 0, 1 - Math.max(0, me?.x ?? 0) / WIDE), much = Math.max(burns.ahead, burns.brakes * 0.5, (burns.left + burns.right + burns.up + burns.down) * 0.3);
    keep({
      hum: [me ? heat * (0.5 + 0.5 * nearestOf(REACTORS, 60)[0]) : 0],
      roar: [Math.min(1, Math.max(0, 1 - gap / HEARS.storm)) ** 1.5, Math.cos(Math.atan2(ship.y, ship.x) - space.heading) * 0.7],
      thrust: me ? [much ** 0.7 * (0.35 + 0.65 * close), burns.brakes > burns.ahead ? 0.5 : -0.5 * Math.min(1, me.x / 20), 5700 * much * (0.35 + 0.5 * close)] : [0],
      fire: nearestOf(space.fires, HEARS.trouble),
      weld: space.hull < space.fit.mostHull && people.some((one) => near(one, REPAIR) && one.work && !one.isUp && one.breath >= 0) ? from(REPAIR, HEARS.trouble) : [0],
      engine: [...nearestOf(REACTORS, HEARS.engine), 0.94 + 0.16 * heat],
      charge: charging ? [charging[1] * (0.4 + 0.6 * charging[0]), charging[2], 0.6 + 1.1 * charging[0]] : [0],
      gatling: nearestOf(GUNS.filter((_, i) => arms.barrels[i].isRoaring), LOUD.gun),
      flame: [...nearestOf(GUNS.filter((_, i) => arms.barrels[i].isBurning), LOUD.gun), 1 + 0.45 * Math.max(...arms.barrels.map(({ isBurning, jet }) => (isBurning ? jet : 0)))],
      // Foam that goes in sounds as it does when it comes out, but softer, and higher the fuller it is.
      spray: spraying ?? (filling ? [0.45 * from(filling, HEARS.trouble)[0], from(filling, HEARS.trouble)[1], 0.8 + 0.5 * filling.breath] : [0]),
    });
  }
  const near = (one, to) => Math.hypot(one.x - to.x, one.y - to.y) < SEAT_REACH;

  // ---- Signs ----

  const shapes = Object.fromEntries(Object.entries(SIGNS).map(([kind, lines]) => [kind, new Path2D(lines)]));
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

  /** Where to stand for something, with its sign on the floor. */
  function drawPost({ kind, x, y }, isNear) {
    c.fillStyle = "#eadccb1c";
    c.beginPath();
    c.arc(x, y, 1.6, 0, 7);
    c.fill();
    drawRing(x, y, 1.6, isNear);
    drawSign(kind, x, y, 1.7, isNear ? "#fff" : "#eadccb");
  }

  /** Posts that burn, so that nobody can work there, and for whoever is at a post and sees the ship from far away, one fire in each room: a flame that blinks. */
  function drawBurning(posts, fires, now) {
    if (now % 900 > 600) return;
    const size = Math.max(1.9, 26 / view.scale), rooms = new Map();
    for (const one of fires) if (isBlaze(one) && !posts.some((post) => roomAt(post) === roomAt(one)) && !(rooms.get(roomAt(one))?.size >= one.size)) rooms.set(roomAt(one), one);
    for (const { x, y } of [...posts, ...rooms.values()]) {
      c.fillStyle = "#0b0c0fd0";
      c.beginPath();
      c.arc(x, y, size * 0.72, 0, 7);
      c.fill();
      drawSign("fire", x, y, size, "#ff6a2c", 2.4);
    }
  }

  /** Around something that one can take along. */
  function drawReady(it, isNear) {
    drawRing(it.x, it.y, reachOf(it) + (isCrate(it) ? 0.5 : 0.35), isNear);
  }

  /** The key for what is near, above it, with one word. On a phone, the button says it. */
  function drawKey({ kind, at, isNow = false }) {
    if (kind === "drop" && (isClicked || isSpraying || !toDo.has("drop"))) return;
    const key = kind === "reload" ? "R" : "E", word = WORDS[kind].toUpperCase();
    const x = Math.round(view.left + at.x * view.scale), y = Math.round(view.top + (at.y - 1.6) * view.scale - 20);
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    c.font = '15px Anton, sans-serif';
    c.textBaseline = "middle";
    c.textAlign = "left";
    const cap = key && c.measureText(key).width + 14, long = c.measureText(word).width, from = x - (cap + long + 22) / 2;
    c.fillStyle = "#0b0c0fe0";
    c.fillRect(from, y - 15, cap + long + 22, 30);
    if (key) {
      c.fillStyle = isNow ? "#ff8a3c" : "#eadccb";
      c.fillRect(from + 4, y - 11, cap, 22);
      c.fillStyle = "#0b0c0f";
      c.fillText(key, from + 11, y + 1);
    }
    c.fillStyle = key ? "#f2f2f2" : "#a2a2a2";
    c.fillText(word, from + cap + 11, y + 1);
    aboard();
  }

  /** What is too far away to see: a mark at the edge of the screen, on its side. Fires blink, and with an empty extinguisher in our hands, there is one for where it fills up. */
  function drawAlarms({ fires }, now) {
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    if (can && !can.breath) markSide(REFILL, "#eef4f8");
    if (now % 900 <= 600) for (const one of fires) markSide(one, "#ff6a2c");
  }
  function markSide({ x, y }, color) {
    const [px, to] = onScreen(x, y), py = Math.max(110, Math.min(view.height - 60, to));
    if (px > 0 && px < view.width) return;
    const side = px > 0 ? 1 : -1, at = px > 0 ? view.width - 14 : 14;
    c.fillStyle = color;
    c.beginPath();
    for (const [dx, dy] of [[0, 0], [-14, -10], [-14, 10]]) c.lineTo(at + dx * side, py + dy);
    c.fill();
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

/** Always the same stars, at places from 0 to 1. The deeper, the nearer they are. Most are far away and dim. The few near ones race past, and say how fast the ship is and which way it goes. */
const STARS = (() => {
  let seed = 7;
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 560 }, () => ({ x: dice(), y: dice(), depth: 0.1 + dice() ** 3 * 0.85 }));
})();
