// Who is after us, at the top of the screen for everyone: also for who is in the engine room and can't see it.

import { el } from "./kit.js";

/** The same as in live/battle.blood and live/mission.blood: how many rounds a guard takes, how many more for each core on board, and for one on the straight way. */
const TOUGH = 40, TOUGHER = 15, HARDER = 75, CORES = 3, NOWHERE = 255;
/** Who guards each kind of place, as in docs/world.md. */
const NAMES = { wreck: "Ticks", station: "Sentinel", raider: "Raider", rocks: "Maw", gate: "Leviathan" };

export function threat(main) {
  // Nobody real is in it, and it says so.
  const name = el("b", {}), bar = el("i", {}), box = el("section", { class: "threat gone" }, el("p", { role: "status" }, name), el("div", { ariaHidden: "true" }, bar));
  main.append(box);
  let isShown = false, shown = "";
  return {
    /** Call it for every frame. At the helm, it makes room for the compass. */
    update({ places, cores, guard, isAwake, foeHull, over }, isPilot) {
      const isHere = guard < NOWHERE && isAwake && foeHull > 0 && !over;
      main.classList.toggle("steers", isPilot);
      if (isHere !== isShown) {
        isShown = isHere;
        box.classList.toggle("gone", !isHere);
        if (isHere) name.replaceChildren((places[guard].isHard ? "Great " : "") + NAMES[places[guard].kind], el("small", {}, "NPC"));
      }
      // Once it is lost, the empty bar fades out.
      if (!isHere && foeHull > 0) return;
      const all = TOUGH + TOUGHER * Math.min(CORES, cores) + (places[guard]?.isHard ? HARDER : 0), left = `${Math.min(100, (foeHull / all) * 100)}%`;
      if (left !== shown) bar.style.width = shown = left;
    },
  };
}
