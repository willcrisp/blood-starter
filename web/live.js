// A room that several people are in at the same time.
//
//   import { join } from "./live.js"
//   const room = await join("my-room", { name: "Ann", pass })
//   room.onchange = () => show(room)       // people, isStarted, online and sorry
//   room.push(1, 0)                        // to the right, until told otherwise
//   for (const one of room.draw(time)) …   // in requestAnimationFrame, with the time that it says
//
// What happens in a room, and how pages stay together, is in the `live` folder, in Blood. This file only moves bytes, and gives each area its part of the numbers to read.

import { readBoosts } from "./boosts.js";
import { readBosses, readPlaces } from "./bosses.js";
import { readVote } from "./cards.js";
import { readCrates } from "./crates.js";
import { readHits } from "./damage-numbers.js";
import { readFires } from "./fire.js";
import { readGuns, readShells } from "./guns.js";
import { readHelm } from "./helm.js";
import { readHoles } from "./hole.js";
import { readPower } from "./power.js";
import { readRelics } from "./relics.js";
import { readScrap } from "./scrap.js";
import { readSwarm } from "./swarm.js";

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

/** Joins a room. Its code is made of a-z, 0-9 and dashes. Who comes back with the same `pass` gets their place back, and `key` is the secret of their stoker (web/stoker.js). `lag` delays every
 * message by so many milliseconds each way, for testing. */
export async function join(code, { name, pass, key = "", lag = 0 }) {
  blood ??= await load();
  return new Room(code, name, pass, key, lag);
}

class Room {
  /** Everyone here, also you: `{ id, name, color, here, role, level, talents, maps, isReady }`. `role` counts as `ROLES` in web/stoker.js, and `talents` is what they have of each branch, with a bit for each talent, and then of the mixed ones, as in web/talents.js. `here` is false while someone's connection is gone or their page is hidden. */
  people = [];
  /** Your id in `people`. */
  you = 0;
  online = false;
  /** Whether everyone is in the holding screen, and not in the lobby. */
  isStarted = false;
  /** Why you can't be here, or nothing. */
  sorry = "";
  /** In the lobby after a run, how it went: `{ isWon, seconds, points, plain, times, kills, bosses, scrap, place, map, opened, lines: [{ name, color, kills, crates, mended, doused }] }`, and else null. `points` are `plain` ones for kills, `times` as many in tenths if it was won. `place` is where it is among the best runs on that map, or 0, and `opened` the map that it has opened, or 0. */
  tally = null;
  /** Which map is chosen, from 1, and the highest one that this crew can choose. */
  map = 1;
  mostMaps = 1;
  /** What you keep between runs: `{ role, maps, careers: [{ xp, level, left, next, needs, talents }] }`, with a career for each role. `left` is how many points aren't used, `needs` how much XP is missing for the next level, and `next` how far it is to that, from 0 to 1. */
  stoker = null;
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

  constructor(code, name, pass, key, lag) {
    this.#room = lend([code, name, pass, key].map((text) => encoder.encode(text)), blood.live_open);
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

  // In the lobby. What becomes of it comes back in `onchange`.
  pickRole(role) {
    blood.live_role(this.#room, role);
    this.#work();
  }

  /** All four depths at once, `[3, 0, 5, 0]`. */
  pickTalents(role, talents) {
    blood.live_talents(this.#room, role, ...[0, 1, 2, 3, 4].map((branch) => talents[branch] ?? 0));
    this.#work();
  }

  pickMap(map) {
    blood.live_map(this.#room, map);
    this.#work();
  }

  ready(isReady) {
    blood.live_ready(this.#room, isReady ? 1 : 0);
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

  /** Pushes you to the side and down until told otherwise, both from -1 to 1. With `grab` you hold on to what is near, and with `work` you steer, shoot or repair, whatever is there to do. `pick` is which way we spray, from 1 to `WAYS` in web/hold.js, 1 at the cannon, to load it, or what the workstation makes of a gun, as in web/bench.js, or where the power goes, as in web/power.js. At the helm, it asks for a sidestep or the wormhole, as in web/helm.js. With a crate on our shoulder, it is which way we throw it, or `PUT_DOWN`, and while there are cards, our vote. */
  push(x, y, grab = false, work = false, pick = 0) {
    blood.live_push(this.#room, Math.round(x * 15) + 15, Math.round(y * 15) + 15, grab ? 1 : 0, work ? 1 : 0, pick);
  }

  /** The fight as `draw` last had it: `{ seconds, over, still, hull, heading, storm, fit, helm, guns, sparks, hits, cannon, holes, shells, swarm, scrap, level, part, scraps, lifts, boosts, bosses, places, fires, made, opened, vote, waves, trail, relic, isSawing, relics, trails, score, power }`. `over` counts the moments since the end, `still` is for how many more
   * seconds everything stands still, `heading` is where the bow points in space, in radians, and `storm` how far the storm is from the middle. `trail` is where the radar has been. The rest is in the files that read it. */
  space = null;

  /** Where everyone is: `[{ id, x, y, vx, vy, px, py, grab, work, breath, isUp, pick, load, can }]`, also what lies around on board, and the ship. Call it for every frame, because it also
   * moves them. `now` is when the frame shows, which `requestAnimationFrame` says. With `performance.now()`, everything would tremble. */
  draw(now) {
    const bytes = this.#take(blood.live_draw(this.#room, now)), n = new Float32Array(bytes.buffer), all = [];
    this.#post();
    if (!n.length) return all;
    let i = 0;
    const next = () => n[i++];
    // The same order as in `put_space` in live/sight.blood. JavaScript goes through this from the top, too.
    this.space = {
      seconds: next(), over: next(), still: next(), hull: next(), heading: next(), storm: next(),
      // `steps` is how far each upgrade is, in the order of `UPGRADES` in web/upgrades.js.
      fit: { steps: Array.from({ length: 17 }, next), up: next(), mostHull: next(), dash: next(), charge: next(), isBurnt: next() === 1 },
      ...readHelm(next),
      ...readGuns(next),
      hits: readHits(next),
      holes: readHoles(next), shells: readShells(next), swarm: readSwarm(next), ...readScrap(next), ...readBoosts(next), bosses: readBosses(next), places: readPlaces(next), fires: readFires(next),
      ...readCrates(next),
      vote: readVote(next), waves: next(),
      trail: Array.from({ length: next() }, () => ({ x: next(), y: next() })),
      ...readRelics(next),
      score: { kills: next(), bosses: next(), lost: next(), points: next(), times: next() },
      power: readPower(next),
    };
    while (i < n.length) all.push({ id: next(), x: next(), y: next(), vx: next(), vy: next(), px: next(), py: next(), grab: next() === 1, work: next() === 1, breath: next(), isUp: next() === 1, pick: next(), load: next(), can: next() });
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
    const { online, you, started, sorry, people, tally, map, mostMaps, stoker } = JSON.parse(decoder.decode(this.#take(length)));
    Object.assign(this, { online, you, isStarted: started, sorry, people, map, mostMaps, stoker, tally: tally && { ...tally, isWon: tally.is_won } });
    this.onchange();
  }
}
