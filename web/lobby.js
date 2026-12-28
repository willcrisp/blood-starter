// How people join: a box for a name on the first visit, and then the lobby, where they meet, choose a map, and each pick a role and talents. The run starts with the last one who is ready.
// `docs/progress.md` says how all of that goes together. The server decides, and what is on the screen is always what it said last.

import { bestRuns } from "./best.js";
import { count, el } from "./kit.js";
import { mapPicker } from "./maps.js";
import { ROLES, deviceLink } from "./stoker.js";
import { branchesOf, smallTree } from "./talents.js";
import { SIGNS } from "./use.js";

/** One for each `color` that a person can have (`COLORS` in `live/room.blood`). */
export const COLORS = ["#ff4258", "#e8b04a", "#c98bff", "#eadccb", "#f0803c", "#ff93ae", "#8fb7a5", "#74b4ff"];

/** The most people on one ship (`PEOPLE` in `live/room.blood`). */
const PEOPLE = 6;

/** The name of the game, above the first two screens. The picture is made by `art/page.js`. */
const title = () => el("h1", { class: "title" }, el("img", { src: "title.webp", alt: "WFTL", width: 1603, height: 686 }), "Way Faster Than Light");

/** A sign for each of `ROLES`: what they work at. */
const ROLE_SIGNS = [SIGNS.steer, SIGNS.gun, SIGNS.repair];
function roleSign(role) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  path.setAttribute("d", ROLE_SIGNS[role]);
  svg.append(path);
  return svg;
}

/** Where the browser remembers that somebody has picked a role. */
const PICKED = "picked a role";

/** Asks for a name, and goes away once there is one. */
export function askName(main, old = "") {
  return new Promise((done) => {
    const input = el("input", { id: "name", maxLength: 20, required: true, value: old, autocomplete: "nickname", spellcheck: false, enterKeyHint: "go" });
    const form = el("form", { class: "panel" }, el("label", { htmlFor: "name" }, "Pick a nickname"), el("div", { class: "row" }, input, el("button", { class: "main" }, "Join")));
    form.onsubmit = (event) => {
      event.preventDefault();
      if (!input.value.trim()) return input.select();
      main.replaceChildren();
      done(input.value.trim());
    };
    main.replaceChildren(title(), form);
    input.focus();
    input.select();
  });
}

/** The lobby. */
export function lobby(main, room, { code, key, rename, last, rejoin, openBest, openTalents }) {
  const people = el("ul", { class: "crew", "aria-label": "People here" }), maps = mapPicker((map) => room.pickMap(map));
  // A free place next to them, for whoever comes along
  const invite = el("button", { class: "invite" }, el("i"), "Invite");
  /** The mech of each person, by their number, so that only who is new steps in. */
  const crew = new Map();
  const copy = el("button", { onclick: async () => {
    // Without HTTPS, browsers don't let us at the clipboard. Then the address bar has the link.
    try {
      await navigator.clipboard.writeText(location.origin + location.pathname + location.hash);
      copy.textContent = "Copied";
    } catch {
      copy.textContent = "Copy it from the address bar";
    }
    setTimeout(() => (copy.textContent = "Copy link"), 2000);
  } }, "Copy link");
  const me = () => room.people.find((one) => one.id === room.you);
  // Our role, with the level that we have in it. Two people can have the same one.
  const roles = ROLES.map((name, role) => el("button", { type: "button", onclick: () => pickRole(role) }, roleSign(role), el("b", {}, name), el("span", {})));
  // Goes away for good once they have picked one: whoever is new doesn't know that there is a choice.
  const hint = el("p", { class: "pick-one", hidden: Boolean(localStorage.getItem(PICKED)) }, "Pick your role");
  function pickRole(role) {
    localStorage.setItem(PICKED, "1");
    hint.hidden = true;
    room.pickRole(role);
  }
  // The talents of that role: a small picture of the tree as we have it, and what there is to spend, or what the branches are about
  const small = el("i"), whose = el("b"), about = el("span"), tree = el("button", { type: "button", class: "tree", onclick: openTalents }, small, whose, about);
  let drawn = "";
  const ready = el("button", { class: "ready", onclick: () => room.ready(!me()?.isReady) }), waits = el("p", { class: "waits", role: "status" });
  // For who got the code and not the link. A whole link works too. The page starts again when the address changes.
  const other = el("input", { "aria-label": "Code of another lobby", placeholder: "Have a code?", maxLength: 300, required: true, autocomplete: "off", autocapitalize: "none", spellcheck: false, enterKeyHint: "go" });
  const move = el("form", { class: "row" }, other, el("button", {}, "Join"));
  move.onsubmit = (event) => {
    event.preventDefault();
    const wanted = other.value.split("#").pop().replace(/\s/g, "").toLowerCase();
    if (/^[a-z0-9-]{1,40}$/.test(wanted)) return void (location.hash = wanted);
    other.setCustomValidity("A code has only letters, digits and dashes");
    other.reportValidity();
  };
  other.oninput = () => other.setCustomValidity("");
  // The run that we left or fell out of, as long as it is there. Then the way back is the warm button.
  let isBack = false;
  const how = el("b"), who = el("span"), back = el("section", { class: "panel back", hidden: true }, el("p", { role: "status" }, how, who), el("button", { class: "main", onclick: () => rejoin(last.get()) }, "Rejoin"));
  async function look() {
    const game = last.get();
    if (!game || game.code === code) return;
    let found;
    try {
      const answer = await fetch(`game/${game.code}`, { cache: "no-store" });
      if (!answer.ok) return;
      found = await answer.json();
    } catch {
      // Without a connection, we can't tell.
      return;
    }
    // Another tab may have begun another one meanwhile.
    if (!found && last.get()?.code === game.code) last.forget();
    back.hidden = !found;
    isBack = Boolean(found);
    self.update();
    if (!found) return;
    how.textContent = found.names.length ? "Your game is still going" : "Your game is paused";
    who.textContent = found.names.length ? `On board: ${found.names.join(", ")}` : "Nobody is on board";
  }
  // The score to beat on this map, once there is one
  const toBeat = el("span"), board = el("button", { class: "link best", onclick: openBest }, "Leaderboard", toBeat);
  let runs = [];
  bestRuns().then((all) => ((runs = all), self.update()));
  // How others get in, and we to them. It opens over the lobby, and Esc or a tap next to it closes it.
  const ways = el("div", { class: "panel ways", popover: "auto" }, el("h2", { class: "shout" }, code), copy, move, deviceLink(key));
  invite.popoverTargetElement = ways;
  main.append(title(), board, el("section", { class: "lobby" }, maps.node, el("div", { class: "stand" }, people, invite),
    el("div", { class: "deck" }, back, hint, el("div", { class: "picks", role: "group", ariaLabel: "Your role" }, ...roles), tree, ready, waits)), ways);
  const self = {
    stop: () => clearInterval(looking),
    update() {
      const mine = me(), others = room.people.filter((one) => !one.isReady && one.id !== room.you), isAlone = room.people.length < 2;
      maps.update(room);
      invite.hidden = room.people.length >= PEOPLE;
      const best = runs.find((run) => run.map === room.map);
      toBeat.textContent = best ? count(best.points) : "";
      roles.forEach((button, role) => {
        button.ariaPressed = String(mine?.role === role);
        button.querySelector("span").textContent = `Level ${room.stoker?.careers[role].level ?? 0}`;
      });
      const role = mine?.role ?? 0, career = room.stoker?.careers[role], points = career?.left ?? 0, picks = career?.talents ?? [0, 0, 0, 0, 0];
      whose.textContent = `${ROLES[role]} talents`;
      about.textContent = points ? `${points} point${points === 1 ? "" : "s"} to spend` : branchesOf(role);
      if (drawn !== (drawn = `${role} ${picks}`)) small.replaceChildren(smallTree(role, picks));
      tree.classList.toggle("some", points > 0);
      ready.disabled = !room.online;
      ready.textContent = isAlone ? "Start" : mine?.isReady ? "Not ready" : "Ready";
      ready.classList.toggle("main", !mine?.isReady && !isBack);
      waits.textContent = isAlone ? "" : others.length ? `Waiting for ${others.map((one) => one.name).join(", ")}` : "Everyone waits for you";
      for (const id of crew.keys()) if (!room.people.some((one) => one.id === id)) {
        crew.get(id).remove();
        crew.delete(id);
      }
      for (const one of room.people) {
        if (!crew.has(one.id)) {
          const isMe = one.id === room.you;
          crew.set(one.id, el("li", {}, el("i"), isMe ? el("button", { class: "link name", title: "Change name", onclick: rename }) : el("span", { class: "name" }), el("p", { class: "role" })));
          people.append(crew.get(one.id));
        }
        const mech = crew.get(one.id), role = mech.querySelector(".role");
        mech.style.setProperty("--color", one.color);
        mech.classList.toggle("ready", one.isReady);
        mech.querySelector(".name").textContent = one.name;
        const text = `${ROLES[one.role]} ${one.level}`;
        if (role.textContent !== text) role.replaceChildren(roleSign(one.role), text);
      }
    },
  };
  const looking = setInterval(look, 4000);
  look();
  return self;
}
