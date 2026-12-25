// How people join: a box for a name on the first visit, and then the lobby, where they wait for each other.

import { bestRuns } from "./best.js";
import { count, el } from "./kit.js";

/** One for each `color` that a person can have (`COLORS` in `live/room.blood`). */
export const COLORS = ["#ff4258", "#e8b04a", "#c98bff", "#eadccb", "#f0803c", "#ff93ae", "#8fb7a5", "#74b4ff"];

/** The name of the game, above the first two screens. The picture is made by `art/page.js`. */
const title = () => el("h1", { class: "title" }, el("img", { src: "title.webp", alt: "WFTL", width: 1603, height: 686 }), "Way Faster Than Light");

/** The ships, as large as they are next to each other. Only the first one flies so far. */
const ships = () => el("ul", { class: "ships", "aria-label": "Ships" },
  el("li", { "aria-current": "true" }, el("img", { src: "ember-roof.webp", alt: "", width: 628, height: 230 }), el("b", {}, "3 players")),
  el("li", { class: "later" }, el("img", { src: "cinder-roof.webp", alt: "", width: 1168, height: 208 }), el("b", {}, "5 players"), el("span", {}, "Coming soon")));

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

/** The lobby. Anyone can start, and that takes everyone along. */
export function lobby(main, room, { code, rename, last, rejoin, openBest }) {
  const people = el("ul", { class: "crew", "aria-label": "People here" }), goal = el("p", { class: "goal" });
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
  const start = el("button", { class: "main", onclick: () => room.start() }, "Start");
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
  // The run that we left or fell out of, as long as it is there.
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
    start.classList.toggle("main", !found);
    if (!found) return;
    how.textContent = found.names.length ? "Your game is still going" : "Your game is paused";
    who.textContent = found.names.length ? `On board: ${found.names.join(", ")}` : "Nobody is on board";
  }
  look();
  const looking = setInterval(look, 4000);
  // The score to beat, once there is one
  const toBeat = el("span"), board = el("button", { class: "best", onclick: openBest }, "Leaderboard", toBeat);
  bestRuns().then(([first]) => first && (toBeat.textContent = `Best ${count(first.points)}`));
  main.append(title(), el("section", { class: "lobby" }, back, goal, ships(), people, el("div", { class: "panel" }, el("h2", { class: "shout" }, code), el("div", { class: "row" }, start, copy), move, board)));
  return {
    stop: () => clearInterval(looking),
    update() {
      start.disabled = !room.online;
      goal.textContent = room.goal ?? "";
      for (const id of crew.keys()) if (!room.people.some((one) => one.id === id)) {
        crew.get(id).remove();
        crew.delete(id);
      }
      for (const one of room.people) {
        if (!crew.has(one.id)) {
          crew.set(one.id, el("li", {}, el("i"), el("span"), ...(one.id === room.you ? [el("button", { class: "link", onclick: rename }, "Change")] : [])));
          people.append(crew.get(one.id));
        }
        const mech = crew.get(one.id);
        mech.style.setProperty("--color", one.color);
        mech.querySelector("span").textContent = one.name;
      }
    },
  };
}
