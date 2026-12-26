// The leaderboard: the best runs that any crew has had on this server. `live/board.blood` keeps it, and `/best` has it for everyone. Each map has its own.

import { count, el } from "./kit.js";
import { MAPS } from "./maps.js";
import { clockOf } from "./paint.js";

/** `[{ points, seconds, is_won, kills, bosses, scrap, crew, at, map }]`, the best one first. Without a connection, there are none. */
export async function bestRuns() {
  try {
    const answer = await fetch("best", { cache: "no-store" });
    return answer.ok ? (await answer.json()).runs : [];
  } catch {
    return [];
  }
}

export function best(main, room, { tally, close }) {
  const list = el("div", { class: "runs", tabIndex: 0, role: "region", ariaLabel: "The best runs" }), back = el("button", { onclick: close }, "Back");
  const leave = ({ key }) => key === "Escape" && close();
  addEventListener("keydown", leave);
  // It opens with the map that we have just played, or are about to.
  let map = tally?.map ?? room.map, all = null;
  const tabs = MAPS.map(({ name }, i) => el("button", { onclick: () => ((map = i + 1), show()) }, name));
  function show() {
    tabs.forEach((tab, i) => (tab.ariaPressed = String(i + 1 === map)));
    if (!all) return;
    const runs = all.filter((run) => run.map === map);
    list.scrollTop = 0;
    if (!runs.length) return list.replaceChildren(el("p", {}, "No runs yet"));
    const title = (text) => el("th", { scope: "col" }, text);
    list.replaceChildren(el("table", {},
      el("thead", {}, el("tr", {}, title("#"), title("Crew"), title("Players"), title("Time"), title("Points"))),
      el("tbody", {}, ...runs.map((run, i) => el("tr", { class: tally?.map === map && tally.place === i + 1 ? "ours" : "" },
        el("td", {}, String(i + 1)),
        el("th", { scope: "row" }, run.crew.join(", ")),
        el("td", {}, String(run.crew.length)),
        // Who got through, and who only got so far
        el("td", {}, clockOf(run.seconds), run.is_won ? el("i", {}, "Through") : ""),
        el("td", {}, count(run.points)))))));
    list.querySelector(".ours")?.scrollIntoView({ block: "center" });
  }
  show();
  bestRuns().then((runs) => ((all = runs), show()));
  main.append(el("section", { class: "best-runs" }, el("h2", { class: "shout" }, "Leaderboard"), el("div", { class: "panel" }, el("div", { class: "tabs", role: "group", ariaLabel: "Map" }, ...tabs), list, back)));
  back.focus({ preventScroll: true });
  return { stop: () => removeEventListener("keydown", leave) };
}
