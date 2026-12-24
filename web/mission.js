// What this is about, in as few words as possible: the brief at the start, and then only the cores in a corner, with a line when there is something to do right now.
// The rules are in `live/mission.blood`.

import { gapTo } from "./blast.js";
import { el } from "./kit.js";

/** The same as in live/mission.blood, in units of space. */
export const SLOW = 6;
const CORES = 3, NEAR = 45, GATE_REACH = 90, NOWHERE = 255;
/** From here on, the Gate is on the helm's screen, and it is time to say what to do there. */
const GATE_SEEN = 260;
/** The brief stays at least this long, in seconds, and then until one runs. But never so long that it hides a fight. */
const READ = 6, LONGEST = 15;

/** The line below the ending: how far they got, and how long it took. */
export function verdict(space) {
  // `over` counts the moments since then.
  const seconds = Math.max(0, Math.round(space.seconds - space.over / 20)), cores = space.cores;
  return `${cores} ${cores === 1 ? "core" : "cores"} in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function mission(main, room) {
  const brief = el("p", { class: "brief" }, el("b", { class: "shout" }, room.goal), el("span", {}, "A star blew up. Outrun it."));
  const marks = Array.from({ length: CORES }, () => el("i", {})), line = el("p", { class: "now", role: "status" });
  main.append(el("section", { class: "cores", ariaLabel: "Cores on board" }, ...marks), line, brief);
  let began = null, isRead = false, cleared = 0, clearedAt = -Infinity, clearingAt = 0;

  /** What there is to do where we are, or nothing. */
  function advice(space, ship, cores) {
    const far = ({ x, y }) => Math.hypot(x - ship.x, y - ship.y), speed = Math.hypot(ship.vx, ship.vy), gate = space.places.at(-1);
    if (cores >= CORES && far(gate) < GATE_REACH) return speed < SLOW ? "Hold on, the Gate is opening" : "Stop here, the Gate is opening";
    if (cores >= CORES && space.opened > 0) return "Back into the Gate";
    if (cores >= CORES && far(gate) < GATE_SEEN) return "Stop inside the Gate";
    if (space.seconds - clearedAt < 4) return "Salvage: air, and a crate in the airlock";
    const here = space.places.find((one) => one !== gate && (!one.isDone || one.kind === "yard") && far(one) < NEAR * 1.6);
    if (here && gapTo(space, here) > 0 && (here.isFree || here.kind === "rocks")) {
      const isHere = far(here) < NEAR && speed < SLOW;
      if (here.kind === "yard") return isHere ? "The yard repairs the ship" : "Stop here for repairs";
      if (here.kind === "barge") return isHere ? "Taking the crates" : "Stop here for the crates";
      return isHere ? "Taking the core" : "Stop here for the core";
    }
    if (cores < CORES && far(gate) < GATE_SEEN) return `The Gate needs ${CORES - cores} more ${CORES - cores === 1 ? "core" : "cores"}`;
    if (gapTo(space, ship) < 0) return "The blast is breaking the hull";
    if (cores >= CORES && space.guard === NOWHERE) return "To the Gate";
    return "";
  }

  return {
    /** Call it for every frame, with what `room.draw` gave, whether we run, and whether we are at a post, where the brief would be in the way. */
    update(space, ship, isRunning, isBusy) {
      began ??= space.seconds;
      if (isBusy || space.seconds - began > (isRunning || space.holes.length ? READ : LONGEST)) isRead = true;
      brief.classList.toggle("gone", isRead || space.over > 0);
      // Who comes on board later has not cleared anything.
      const now = space.nests.filter((one) => one.isCleared).length;
      if (now <= cleared || space.seconds - began < 0.5) [cleared, clearingAt] = [now, space.seconds];
      // A page can be wrong about the last shot for a moment, so it waits a bit before it says so.
      else if (space.seconds - clearingAt > 0.3) [cleared, clearedAt] = [now, space.seconds];
      const cores = space.cores;
      marks.forEach((mark, i) => {
        mark.classList.toggle("full", i < cores);
        mark.style.setProperty("--full", i === cores ? space.taken : 0);
      });
      const next = space.over > 0 ? "" : advice(space, ship, cores);
      if (next !== line.textContent) line.textContent = next;
      // How far the Gate is open, for those who can't see it from where they are
      line.style.setProperty("--full", space.opened);
    },
  };
}
