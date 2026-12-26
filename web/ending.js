// How a run ended, over the whole screen: the ship on its way into the light, or what is left of it. And after that, the scoreboard, for as long as one likes.

import { count, el } from "./kit.js";
import { COLORS } from "./lobby.js";
import { mapName } from "./maps.js";
import { clockOf } from "./paint.js";
import { timesOf } from "./score.js";

const PICTURES = { won: ["through.webp", 1229, 680], lost: ["lost.webp", 1207, 715] };

/** Gets the pictures before anyone needs them, because an ending only lasts for some seconds. */
export const prepare = () => Object.values(PICTURES).map(([src]) => Object.assign(new Image(), { src }));

/** The line below it: how long it took, or how far they got, and what they beat. The clock goes on for `over` moments after that. */
export const verdict = ({ seconds, over, score }) => `${clockOf(Math.max(0, seconds - over / 20))} · ${score.kills} kills · ${score.bosses} ${score.bosses === 1 ? "boss" : "bosses"}`;

const titleOf = (isWon) => (isWon ? "You're through" : "Burnt out");

/** `title` is what it shouts, and `line` one short sentence below it, if there is one. */
export function ending({ isWon, title = titleOf(isWon), line = "" }) {
  const how = isWon ? "won" : "lost", [src, width, height] = PICTURES[how];
  return el("section", { class: `ending ${how}`, role: "status" }, el("img", { src, width, height, alt: "" }), el("h2", { class: "shout" }, title), el("p", {}, line));
}

/** What one can be best at: `[field, title]`. */
const FEATS = [["kills", "Kills"], ["crates", "Crates"], ["mended", "Repaired"], ["doused", "Fires out"]];

/** The crew, one line each, with a mark at whoever did the most of something. */
function crewOf(lines) {
  const most = Object.fromEntries(FEATS.map(([feat]) => [feat, Math.max(...lines.map((one) => one[feat]))]));
  return el("table", {},
    el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Crew"), ...FEATS.map(([, title]) => el("th", { scope: "col" }, title)))),
    el("tbody", {}, ...lines.map((one) => el("tr", {},
      el("th", { scope: "row", "--color": COLORS[one.color] }, one.name),
      ...FEATS.map(([feat]) => el("td", { class: one[feat] && one[feat] === most[feat] && lines.length > 1 ? "most" : "" }, count(one[feat])))))));
}

/** The screen after a run that we were in. */
export function scoreboard(main, room, { tally, openBest, close }) {
  const { isWon, seconds, points, plain, times, kills, bosses, scrap, place, map, opened, lines } = tally;
  const fact = (value, name) => el("div", {}, el("dt", {}, name), el("dd", {}, value));
  const button = el("button", { class: "main", onclick: close }, "To the lobby");
  main.append(el("section", { class: `tally ${isWon ? "won" : "lost"}` },
    el("h2", { class: "shout" }, titleOf(isWon)),
    // What the multiplier did, or would have done
    el("p", { class: "sum", hidden: times <= 10 }, ...(isWon ? [`${count(plain)} `, el("b", {}, timesOf(times))] : [el("s", {}, timesOf(times)), " lost with the ship"])),
    el("p", { class: "points" }, el("b", {}, count(points)), " points"),
    el("p", { class: "place", hidden: !place }, `${place === 1 ? "The best run" : `Number ${place}`} on ${mapName(map)}`),
    el("p", { class: "opened", hidden: !opened }, "New map: ", el("b", {}, mapName(opened))),
    el("div", { class: "panel" },
      el("dl", {}, fact(clockOf(seconds), "Survived"), fact(count(kills), "Kills"), fact(count(bosses), "Bosses"), fact(count(scrap), "Scrap")),
      crewOf(lines),
      el("div", { class: "row" }, button, el("button", { onclick: openBest }, "Leaderboard")))));
  button.focus({ preventScroll: true });
  return {};
}
