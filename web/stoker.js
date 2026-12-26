// What we keep between runs, on the page: the secret by which the server knows our stoker, and how to take it to another device. Without a logon, whoever has the key is that stoker.
// `docs/progress.md` says how it all goes together, and `room.stoker` is what the server has about us.

import { el } from "./kit.js";

/** In the order of `Role` in `live/stoker.blood`. */
export const ROLES = ["Pilot", "Gunner", "Engineer"];

const KEY = /^[a-z0-9]{24,40}$/;

/** The key of this browser, or a new one, which `make` makes up. With a name in the address, for trying things, it is another stoker. `ask` is for a private link that would replace a stoker that has already got somewhere. */
export async function keyOf(given, make, ask) {
  const place = `stoker${given ? ` of ${given}` : ""}`, link = location.hash.match(/^#stoker=(.*)$/)?.[1];
  let key = localStorage.getItem(place);
  if (link !== undefined) {
    // Not in the address any longer than it has to be, because people send each other what is there.
    history.replaceState(null, "", location.pathname + location.search);
    if (KEY.test(link) && link !== key && (!key || !localStorage.getItem(`${place} began`) || (await ask()))) localStorage.setItem(place, (key = link));
  }
  if (!KEY.test(key ?? "")) localStorage.setItem(place, (key = make()));
  return key;
}

/** Remembers that there is something to lose, for the next private link. */
export function remember(given, stoker) {
  if (stoker?.careers.some((one) => one.xp > 0)) localStorage.setItem(`stoker${given ? ` of ${given}` : ""} began`, "1");
}

/** Whether to replace the stoker of this browser. */
export const askReplace = (main) => new Promise((done) => {
  const answer = (is) => () => (main.replaceChildren(), done(is));
  main.replaceChildren(el("section", { class: "panel" },
    el("p", {}, "This link brings another stoker. The one in this browser will be gone."),
    el("div", { class: "row" }, el("button", { class: "main", onclick: answer(false) }, "Keep mine"), el("button", { onclick: answer(true) }, "Replace"))));
});

/** A button that copies our private link, for the lobby. */
export function deviceLink(key) {
  const words = "Use on another device";
  const button = el("button", { class: "link", title: "A private link. Whoever has it plays as you", onclick: async () => {
    const link = `${location.origin}${location.pathname}#stoker=${key}`;
    try {
      await navigator.clipboard.writeText(link);
      button.textContent = "Private link copied";
    } catch {
      // Without HTTPS, browsers don't let us at the clipboard.
      prompt("Your private link", link);
    }
    setTimeout(() => (button.textContent = words), 3000);
  } }, words);
  return button;
}
