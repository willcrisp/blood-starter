// How a run ended, over the whole screen: the ship on its way into the light, or what is left of it.

import { el } from "./kit.js";
import { clockOf } from "./paint.js";

const PICTURES = { won: ["through.webp", 1245, 694], lost: ["lost.webp", 1396, 849] };

/** Gets the pictures before anyone needs them, because an ending only lasts for some seconds. */
export const prepare = () => Object.values(PICTURES).map(([src]) => Object.assign(new Image(), { src }));

/** The line below it: how long it took, or how far they got, and what they beat. */
export const verdict = ({ seconds, score }) => `${clockOf(seconds)} · ${score.kills} kills · ${score.bosses} ${score.bosses === 1 ? "boss" : "bosses"}`;

/** `title` is what it shouts, and `line` one short sentence below it, if there is one. */
export function ending({ isWon, title = isWon ? "You're through" : "Burnt out", line = "" }) {
  const how = isWon ? "won" : "lost", [src, width, height] = PICTURES[how];
  return el("section", { class: `ending ${how}`, role: "status" }, el("img", { src, width, height, alt: "" }), el("h2", { class: "shout" }, title), el("p", {}, line));
}
