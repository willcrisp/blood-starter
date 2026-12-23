// How people join: a box for a name on the first visit, and then the lobby, where they wait for each other.

import { el } from "./kit.js";

/** One for each `color` that a person can have (`COLORS` in `live/room.blood`). */
export const COLORS = ["#ff4258", "#e8b04a", "#c98bff", "#eadccb", "#f0803c", "#ff93ae", "#8fb7a5", "#ffe6a3"];

/** Asks for a name, and goes away once there is one. */
export function askName(main, old = "") {
  return new Promise((done) => {
    const input = el("input", { id: "name", maxLength: 20, required: true, value: old, autocomplete: "nickname", spellcheck: false, enterKeyHint: "go" });
    const form = el("form", { class: "card" }, el("label", { htmlFor: "name" }, "Pick a nickname"), el("div", { class: "row" }, input, el("button", { class: "main" }, "Join")));
    form.onsubmit = (event) => {
      event.preventDefault();
      if (!input.value.trim()) return input.select();
      main.replaceChildren();
      done(input.value.trim());
    };
    main.replaceChildren(form);
    input.focus();
    input.select();
  });
}

/** The lobby. Anyone can start, and that takes everyone along. */
export function lobby(main, room, { code, rename }) {
  const people = el("ul", { "aria-label": "People here" });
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
  main.append(el("section", { class: "card lobby" }, el("h1", {}, code), people, el("div", { class: "row" }, start, copy)));
  return {
    update() {
      start.disabled = !room.online;
      people.replaceChildren(...room.people.map((one) => el("li", {}, el("i", { "--color": COLORS[one.color] }), el("span", {}, one.name),
        ...(one.id === room.you ? [el("button", { class: "link", onclick: rename }, "Change")] : []))));
    },
  };
}
