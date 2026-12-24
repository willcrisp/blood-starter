// A room that several people are in at the same time.
//
//   import { join } from "./live.js"
//   const room = await join("my-room", { name: "Ann", pass })
//   room.onchange = () => show(room)       // people, isStarted, online and sorry
//   room.push(1, 0)                        // to the right, until told otherwise
//   for (const one of room.draw(time)) …   // in requestAnimationFrame, with the time that it says
//
// What happens in a room, and how pages stay together, is in the `live` folder, in Blood. This file only moves bytes.

let blood; // the WebAssembly module

async function load() {
  const { instance } = await WebAssembly.instantiateStreaming(fetch("page.wasm"), {});
  instance.exports.__wasm_call_ctors?.();
  return instance.exports;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// Calls `use(address, length, ...)` with bytes copied into the module.
function lend(parts, use) {
  const lent = parts.map((bytes) => {
    const at = blood.blood_alloc(bytes.length || 1, 16) >>> 0;
    if (!at) throw new Error("The page is out of memory");
    return [at, bytes];
  });
  // Allocating can move the module's memory, so copy only when that is done.
  for (const [at, bytes] of lent) new Uint8Array(blood.memory.buffer, at, bytes.length).set(bytes);
  try {
    return use(...lent.flatMap(([at, bytes]) => [at, bytes.length]));
  } finally {
    for (const [at, bytes] of lent) blood.blood_free(at, bytes.length || 1);
  }
}

/** Joins a room. Its code is made of a-z, 0-9 and dashes. Who comes back with the same `pass` gets their place back. `lag` delays every
 * message by so many milliseconds each way, for testing. */
export async function join(code, { name, pass, lag = 0 }) {
  blood ??= await load();
  return new Room(code, name, pass, lag);
}

/** The kinds of places, in the order of `number_of` in `live/view.blood`, and how many places there are. */
const KINDS = ["wreck", "station", "raider", "rocks", "yard", "barge", "gate"], PLACES = 13;
/** The same for `Flock` and `Does` in `live/swarm.blood`, and how much salvage there is. */
const FLOCKS = ["ticks", "mines"], DOES = ["fly", "dive", "digest"], NESTS = 8;

class Room {
  /** Everyone here, also you: `{ id, name, color, here }`. `here` is false while someone's connection is gone or their page is hidden. */
  people = [];
  /** Your id in `people`. */
  you = 0;
  online = false;
  /** Whether everyone is in the holding screen, and not in the lobby. */
  isStarted = false;
  /** Why you can't be here, or nothing. */
  sorry = "";
  /** What everyone is here to do, in one line. The rules for it are in `live/mission.blood`. */
  goal = "Bring 3 cores to the Gate";
  /** Called when any of those changed. */
  onchange = () => {};

  #room;
  #lag;
  #socket = null;
  #tries = 0;
  #timer = 0;
  #retry = 0;
  /** What to do once the connection is gone, if we wanted to go. */
  #left = null;

  constructor(code, name, pass, lag) {
    this.#room = lend([code, name, pass].map((text) => encoder.encode(text)), blood.live_open);
    this.#lag = lag;
    this.#connect();
    // Don't wait for the next try when we can tell that it is worth it.
    addEventListener("online", this.#wake);
    document.addEventListener("visibilitychange", this.#wake);
  }

  /** The name you got, which can be another one than you asked for. */
  get name() {
    return this.people.find((one) => one.id === this.you)?.name ?? "";
  }

  rename(name) {
    lend([encoder.encode(name)], (...args) => blood.live_rename(this.#room, ...args));
    this.#work();
  }

  /** Takes everyone to the holding screen. */
  start() {
    blood.live_start(this.#room);
    this.#work();
  }

  /** Only you go, and the others play on. Resolves once the server knows, or when it takes too long. */
  leave() {
    return new Promise((done) => {
      this.#left = done;
      setTimeout(done, 1000);
      blood.live_leave(this.#room);
      this.#work();
    });
  }

  /** Pushes you to the side and down until told otherwise, both from -1 to 1. With `grab` you hold on to a cell that is near, and with `work` you steer, shoot or patch, whatever is there to do. `pick` is what we choose in the workshop (see web/workshop.js), or which way we spray, from 1 to `WAYS` in web/hold.js. */
  push(x, y, grab = false, work = false, pick = 0) {
    blood.live_push(this.#room, Math.round(x * 15) + 15, Math.round(y * 15) + 15, grab ? 1 : 0, work ? 1 : 0, pick);
  }

  /** The fight as `draw` last had it: `{ hull, foeHull, guard, isAwake, over, heading, seconds, star: { x, y }, blast, at, taken, opened, fit: { speed, turning, brakes, foam, shield, crates, made, up, charge }, guns: [{ aim, heat, isJammed, load, make, steps }], cannon: { aim, shots, load }, air: [one for each room], places: [{ x, y, kind, isDone, isFree, isKnown, isHard }], cores, trail: [{ x, y }], holes: [{ x, y, left }], fires: [{ x, y, size }], shells: [{ id, x, y,
   * vx, vy, left, ours, isBig }], nests: [{ x, y, flock, isCleared, isKnown }], nest, isRoused, swarm: [{ id, x, y, vx, vy, hits, does }], sparks: [{ age, isRail, x, y, toX, toY }] }` (see `Space` in `live/battle.blood`, `Fit` in `live/fit.blood`, `Cannon` in `live/cannon.blood`, `Gun` and `Spark` in `live/guns.blood`, and `live/mission.blood` for the places). `guard` and `at` are places by their number, `cores` is how many are on board, `isHard` are the places with a tougher guard, `isAwake` says that the guard is after us, `taken` and `opened` go up to 1, `trail` is where the ship has been, and `blast` how far the blast has come from the `star`. */
  space = null;

  /** Where everyone is: `[{ id, x, y, vx, vy, px, py, grab, work, breath, angle, isUp, pick }]`, also the power cells and both ships. Call it for every frame, because it also
   * moves them. `now` is when the frame shows, which `requestAnimationFrame` says. With `performance.now()`, everything would tremble. */
  draw(now) {
    const bytes = this.#take(blood.live_draw(this.#room, now)), n = new Float32Array(bytes.buffer), all = [];
    this.#post();
    if (!n.length) return all;
    // The same order as in `View.draw`
    const [hull, foeHull, guard, over, heading, seconds, starX, starY, blast, at, taken, opened, holes, fires, shells, isAwake, marks, swarm, nest, isRoused, sparks] = n;
    let i = 21;
    const next = (count, names) => Array.from({ length: count }, () => Object.fromEntries(names.map((name) => [name, n[i++]])));
    this.space = { hull, foeHull, guard, isAwake: isAwake === 1, over, heading, seconds, star: { x: starX, y: starY }, blast, at, taken, opened, fit: next(1, ["speed", "turning", "brakes", "foam", "shield", "crates", "made", "up", "charge"])[0], guns: next(6, ["aim", "heat", "isJammed", "load", "make", "damage", "second", "third"]).map(({ aim, heat, isJammed, load, make, damage, second, third }) => ({ aim, heat, isJammed: isJammed === 1, load, make, steps: [damage, second, third] })), cannon: next(1, ["aim", "shots", "load"])[0], air: next(12, ["air"]).map(({ air }) => air) };
    this.space.places = next(PLACES, ["x", "y", "kind", "isDone", "isFree", "isKnown", "isHard"]).map((one) => ({ ...one, kind: KINDS[one.kind], isDone: one.isDone === 1, isFree: one.isFree === 1, isKnown: one.isKnown === 1, isHard: one.isHard === 1 }));
    this.space.cores = this.space.places.filter(({ kind, isDone }) => isDone && kind !== "yard" && kind !== "barge").length;
    this.space.nests = next(NESTS, ["x", "y", "flock", "isCleared", "isKnown"]).map((one) => ({ ...one, flock: FLOCKS[one.flock], isCleared: one.isCleared === 1, isKnown: one.isKnown === 1 }));
    this.space.trail = next(marks, ["x", "y"]);
    this.space.holes = next(holes, ["x", "y", "left"]);
    this.space.fires = next(fires, ["x", "y", "size"]);
    this.space.shells = next(shells, ["id", "x", "y", "vx", "vy", "left", "ours", "isBig"]).map((one) => ({ ...one, isBig: one.isBig === 1 }));
    this.space.swarm = next(swarm, ["id", "x", "y", "vx", "vy", "hits", "does"]).map((one) => ({ ...one, does: DOES[one.does] }));
    Object.assign(this.space, { nest, isRoused: isRoused === 1 });
    this.space.sparks = next(sparks, ["age", "isRail", "x", "y", "toX", "toY"]);
    for (; i < n.length; i += 13) all.push({ id: n[i], x: n[i + 1], y: n[i + 2], vx: n[i + 3], vy: n[i + 4], px: n[i + 5], py: n[i + 6], grab: n[i + 7] === 1, work: n[i + 8] === 1, breath: n[i + 9], angle: n[i + 10], isUp: n[i + 11] === 1, pick: n[i + 12] });
    return all;
  }

  /** How well it goes: `{ trip, off, checks, misses }` (see `live_stats` in `page/page.blood`). */
  stats() {
    return JSON.parse(decoder.decode(this.#take(blood.live_stats(this.#room))));
  }

  #wake = () => {
    if (document.hidden || this.sorry || this.#left) return;
    if (!this.#socket) this.#connect();
    else this.#work();
  };

  #connect() {
    clearTimeout(this.#retry);
    const socket = new WebSocket(new URL("live", location.href.replace(/^http/, "ws").replace(/[?#].*/, "")));
    socket.binaryType = "arraybuffer";
    this.#socket = socket;
    const slow = setTimeout(() => socket === this.#socket && !this.online && this.#lost(), 10_000);
    socket.onopen = () => {
      if (socket !== this.#socket) return;
      blood.live_connect(this.#room, performance.now());
      this.#work();
    };
    socket.onclose = () => {
      clearTimeout(slow);
      if (socket === this.#socket) this.#lost();
    };
    socket.onmessage = async ({ data }) => {
      if (this.#lag) await wait(this.#lag);
      if (socket !== this.#socket) return;
      const known = lend([new Uint8Array(data)], (...args) => blood.live_receive(this.#room, ...args, performance.now()));
      if (!known) return this.#outdated();
      this.#tries = 0;
      sessionStorage.removeItem("live-reloaded");
      this.#work();
    };
  }

  // Forgets the socket.
  #drop() {
    const socket = this.#socket;
    this.#socket = null;
    socket?.close();
    blood.live_lose(this.#room);
    this.#tell();
  }

  #lost() {
    this.#drop();
    if (this.#left) return this.#left();
    if (this.sorry) return;
    // Everyone loses the server at the same moment, so they shouldn't all come back at the same one.
    const pause = Math.min(250 * 2 ** this.#tries++, 5000) * (0.5 + Math.random());
    this.#retry = setTimeout(() => this.#connect(), pause);
  }

  // The server speaks a newer version. Reloading gets the page that goes with it.
  #outdated() {
    this.#drop();
    if (sessionStorage.getItem("live-reloaded")) return console.error("This page and the server don't match");
    sessionStorage.setItem("live-reloaded", "1");
    location.reload();
  }

  // Sends what is due, says what changed, and comes back when there is more to do.
  #work() {
    clearTimeout(this.#timer);
    if (blood.live_is_lost(this.#room, performance.now())) return this.#lost();
    const next = blood.live_due(this.#room, performance.now());
    this.#post();
    this.#tell();
    this.#timer = setTimeout(() => this.#work(), Math.ceil(next));
  }

  #post() {
    for (let n; (n = blood.live_message(this.#room)); ) this.#send(this.#socket, this.#take(n));
  }

  async #send(socket, bytes) {
    if (this.#lag) await wait(this.#lag);
    if (socket?.readyState === WebSocket.OPEN) socket.send(bytes);
  }

  // Copies an answer out of the module. Do it before calling the module again: all answers share one place.
  #take(length) {
    if (!length) return new Uint8Array();
    const at = blood.blood_alloc(length, 16) >>> 0;
    if (!at) throw new Error("The page is out of memory");
    blood.live_take(this.#room, at, length);
    const bytes = new Uint8Array(blood.memory.buffer, at, length).slice();
    blood.blood_free(at, length);
    return bytes;
  }

  #tell() {
    const length = blood.live_news(this.#room);
    if (!length) return;
    const { online, you, started, sorry, people } = JSON.parse(decoder.decode(this.#take(length)));
    Object.assign(this, { online, you, isStarted: started, sorry, people });
    this.onchange();
  }
}
