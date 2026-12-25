// The leaderboard: the best runs that any crew has had on this server. `live/board.blood` keeps it, and `/best` has it for everyone.

import { count, el } from "./kit.js";
import { clockOf } from "./paint.js";

/** `[{ points, seconds, is_won, kills, bosses, scrap, crew, at }]`, the best one first. Without a connection, there are none. */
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
  bestRuns().then((runs) => {
    if (!runs.length) return list.replaceChildren(el("p", {}, "No runs yet"));
    const title = (text) => el("th", { scope: "col" }, text);
    list.replaceChildren(el("table", {},
      el("thead", {}, el("tr", {}, title("#"), title("Crew"), title("Players"), title("Time"), title("Points"))),
      el("tbody", {}, ...runs.map((run, i) => el("tr", { class: tally?.place === i + 1 ? "ours" : "" },
        el("td", {}, String(i + 1)),
        el("th", { scope: "row" }, run.crew.join(", ")),
        el("td", {}, String(run.crew.length)),
        // Who got through, and who only got so far
        el("td", {}, clockOf(run.seconds), run.is_won ? el("i", {}, "Through") : ""),
        el("td", {}, count(run.points)))))));
    list.querySelector(".ours")?.scrollIntoView({ block: "center" });
  });
  main.append(el("section", { class: "best-runs" }, el("h2", { class: "shout" }, "Leaderboard"), el("div", { class: "panel" }, list, back)));
  back.focus({ preventScroll: true });
  return { stop: () => removeEventListener("keydown", leave) };
}
