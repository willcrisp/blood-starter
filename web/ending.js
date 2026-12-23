// How a run ended, over the whole screen: the ship on its way into the light, or what is left of it.

import { el } from "./kit.js";

const PICTURES = { won: ["through.webp", 1335, 752], lost: ["cold.webp", 1841, 782] };

/** Gets the pictures before anyone needs them, because an ending only lasts for some seconds. */
export const prepare = () => Object.values(PICTURES).map(([src]) => Object.assign(new Image(), { src }));

/** `title` is what it shouts, and `line` one short sentence below it, if there is one. */
export function ending({ isWon, title = isWon ? "You're through" : "Gone cold", line = "" }) {
  const how = isWon ? "won" : "lost", [src, width, height] = PICTURES[how];
  return el("section", { class: `ending ${how}`, role: "status" }, el("img", { src, width, height, alt: "" }), el("h2", { class: "shout" }, title), el("p", {}, line));
}
