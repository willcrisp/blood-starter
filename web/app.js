// The page: a name, a lobby, and the holding screen. `#abcdef` in the address is the room, so a link brings people together.
//
// For trying things: `?name=Ann` is someone else in the same browser, and `?lag=80` is a slow connection.

import { join } from "./live.js";
import { askName, lobby } from "./lobby.js";
import { hold } from "./hold.js";
import { scoreboard } from "./ending.js";
import { best } from "./best.js";
import { talents } from "./talents.js";
import { el } from "./kit.js";
import { askReplace, keyOf, remember } from "./stoker.js";
import { tune } from "./music.js";
import { drip, play } from "./sound.js";
import { volume } from "./volume.js";

const settings = new URLSearchParams(location.search);
const main = document.querySelector("main"), state = document.getElementById("state");

const random = (letters, length) => Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => letters[b % letters.length]).join("");
// A name in the address is only for this tab.
const given = settings.get("name");
// Our stoker, for as long as this browser keeps it. A private link brings it from another device, and has to go from the address before that is taken for a room.
const letters = "abcdefghijklmnopqrstuvwxyz012345";
const key = await keyOf(given, () => random(letters, 24), () => askReplace(main));

const codeOf = () => location.hash.match(/^#([a-z0-9-]{1,40})$/)?.[1];
// Short, and without letters that look or sound alike, because people read it to each other.
if (!codeOf()) history.replaceState(null, "", `#${random("abcdefghkmnprstuvwxyz", 6)}`);
const code = codeOf();
addEventListener("hashchange", () => location.reload());

// The last run we were in, `{ code, pass }`, also for when this tab is closed. The lobby offers the way back to it.
const last = {
  key: `game${given ? ` of ${given}` : ""}`,
  get: () => JSON.parse(localStorage.getItem(last.key)),
  set: (game) => localStorage.setItem(last.key, JSON.stringify(game)),
  forget: () => localStorage.removeItem(last.key),
};

// Gives back our place after a reload or a lost connection. Each tab is someone of its own, and holds a lock as long as it is open. So a new
// tab can tell that the one before is closed, and be the same person in the same run.
const lockOf = (pass) => `pass ${pass}`;
const isFree = async (pass) => (await navigator.locks?.request(lockOf(pass), { ifAvailable: true }, Boolean)) ?? false;
let pass = sessionStorage.getItem("pass") ?? random(letters, 24);
const before = last.get();
if (before?.code === code && before.pass !== pass && (await isFree(before.pass))) pass = before.pass;
sessionStorage.setItem("pass", pass);
navigator.locks?.request(lockOf(pass), () => new Promise(() => {}));

volume();
tune("menu");
// Every button answers with a drop, but not during a run, where hands are busy and other things are heard.
addEventListener("click", ({ target }) => {
  const button = target.closest?.("button");
  if (button && !button.matches(".talent, .volume button") && (!document.querySelector("canvas") || button.closest(".menu"))) play(drip, 0.6);
});

const name = given || localStorage.getItem("name") || (await askName(main));
if (!given) localStorage.setItem("name", name);

const room = await join(code, { name, pass, key, lag: Number(settings.get("lag")) || 0 });

// ---- One screen at a time ----

// A screen puts itself into `main`, and returns `{ update, stop }`.
let shown, screen;
/** In the lobby: how the run ended that we were just in, until we have seen it, and whether the best runs or our talents are open. */
let tally = null, isBestOpen = false, isTreeOpen = false, wasStarted = false;
function show(next) {
  if (next !== shown) {
    screen?.stop?.();
    // A run has its own.
    if (next !== hold) tune(next === sorry ? null : "menu");
    main.replaceChildren();
    screen = next(main, room, { code, key, rename, leave, last, rejoin, tally, openBest, openTalents, close });
    shown = next;
  }
  screen.update?.();
}

const openBest = () => ((isBestOpen = true), change());
const openTalents = () => ((isTreeOpen = true), change());
/** One screen back: from the best runs or our talents to where we were, and from the scoreboard to the lobby. */
function close() {
  if (isBestOpen) isBestOpen = false;
  else if (isTreeOpen) isTreeOpen = false;
  else tally = null;
  change();
}

/** To a lobby of our own, which has the way back. */
async function leave() {
  await room.leave();
  location.href = location.pathname + location.search;
}

/** Back to the last run, as who we were there. The page starts again when the address changes. */
function rejoin({ code, pass }) {
  sessionStorage.setItem("pass", pass);
  location.hash = code;
}

async function rename() {
  screen.stop?.();
  shown = screen = undefined;
  room.onchange = () => {};
  const name = await askName(main, room.name);
  room.rename(name);
  if (!given) localStorage.setItem("name", name);
  room.onchange = change;
  change();
}

const sorry = (main, room) => {
  main.append(el("section", { class: "panel" }, el("p", {}, room.sorry), el("button", { onclick: () => location.reload() }, "Try again")));
  return {};
};

function change() {
  remember(given, room.stoker);
  // Once we have heard how the room is
  if (room.online && room.people.length) {
    if (room.isStarted) last.set({ code, pass });
    else if (last.get()?.code === code) last.forget();
  }
  if (room.isStarted) [tally, isBestOpen, isTreeOpen] = [null, false, false];
  else if (wasStarted) tally = room.tally;
  wasStarted = room.isStarted;
  if (room.sorry) show(sorry);
  // Until we know which one it is, there is nothing to show but that we are connecting.
  else if (room.you) show(room.isStarted ? hold : isBestOpen ? best : tally ? scoreboard : isTreeOpen ? talents : lobby);
  if (room.online || room.sorry) {
    clearTimeout(slow);
    slow = 0;
    state.textContent = "";
  } else slow ||= setTimeout(() => (state.textContent = "Connecting…"), 600);
}
// Only if it takes long enough to wonder.
let slow = 0;
room.onchange = change;
change();

// For the browser's console, and the tests.
window.room = room;
