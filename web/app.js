// The page: a name, a lobby, and the holding screen. `#abcdef` in the address is the room, so a link brings people together.
//
// For trying things: `?name=Ann` is someone else in the same browser, and `?lag=80` is a slow connection.

import { join } from "./live.js";
import { askName, lobby } from "./lobby.js";
import { hold } from "./hold.js";
import { el } from "./kit.js";
import { volume } from "./volume.js";

const settings = new URLSearchParams(location.search);
const main = document.querySelector("main"), state = document.getElementById("state");

const random = (letters, length) => Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => letters[b % letters.length]).join("");
const codeOf = () => location.hash.match(/^#([a-z0-9-]{1,40})$/)?.[1];
// Short, and without letters that look or sound alike, because people read it to each other.
if (!codeOf()) history.replaceState(null, "", `#${random("abcdefghkmnprstuvwxyz", 6)}`);
const code = codeOf();
addEventListener("hashchange", () => location.reload());

// Gives back our place after a reload or a lost connection. Each tab is someone of its own.
const pass = sessionStorage.getItem("pass") ?? random("abcdefghijklmnopqrstuvwxyz012345", 24);
sessionStorage.setItem("pass", pass);

// A name in the address is only for this tab.
const given = settings.get("name");
const name = given || localStorage.getItem("name") || (await askName(main));
if (!given) localStorage.setItem("name", name);

const room = await join(code, { name, pass, lag: Number(settings.get("lag")) || 0 });

volume();

// ---- One screen at a time ----

// A screen puts itself into `main`, and returns `{ update, stop }`.
let shown, screen;
function show(next) {
  if (next !== shown) {
    screen?.stop?.();
    main.replaceChildren();
    screen = next(main, room, { code, rename });
    shown = next;
  }
  screen.update?.();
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
  if (room.sorry) show(sorry);
  // Until we know which one it is, there is nothing to show but that we are connecting.
  else if (room.you) show(room.isStarted ? hold : lobby);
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
