// How the cards for our guns and for the cannon read. Which of them come, and what a number stands for, is in `live/gun_cards.blood`, and what each step gives is in `live/guns.blood` and `live/cannon.blood`: change the numbers here with those.

import { MAKES } from "./guns.js";

const WEAPONS = ["Upper", "Lower"], CANNON = 2, OWN = 10, FULL = 20, MOUNT = 30;
/** After so many steps on a path, full power can turn up: `FULL_GUN_AFTER` in Blood. */
export const FULL_AFTER = 8;
const sum = (all) => all.reduce((a, b) => a + b, 0);

/** Signs in a square of 24 by 24, as in `use.js`. */
const SIGNS = {
  damage: "M12 2l2.4 6.2L21 6l-3.4 5.6L22 16l-6.4.2L14 22l-3-5.2L5 20l1.6-6.4L2 10l6.6-.8z",
  rate: "M4 5l7 7-7 7M12 5l7 7-7 7",
  chance: "M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M12 2v5M12 17v5M2 12h5M17 12h5M12 11.4v1.2",
  crit: "M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z",
  shots: "M3 6h12M12 3l3.5 3L12 9M3 18h12M12 15l3.5 3-3.5 3M8 12h12M17 9l3.5 3-3.5 3",
  pierce: "M2 12h18M16 8l4.5 4L16 16M8 4v5M8 15v5M12 4v5M12 15v5",
  area: "M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M12 5.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M12 1.8a10.2 10.2 0 1 0 0 20.4a10.2 10.2 0 1 0 0-20.4",
  gatling: "M3 7h9v10H3zM12 8.5h9M12 12h9M12 15.5h9M5.5 17v3.5M9.5 17v3.5",
  rail: "M2 8.5h20M2 15.5h20M5 5.5v13M9 5.5v13M12.5 12H22",
  lightning: "M13.5 2L5 13.5h6L9.5 22 19 9.5h-6.5z",
  flames: "M12 2.5c1 4 6 6 6 11.5a6 6 0 0 1-12 0c0-2.5 1.2-4 2.5-5.3c.4 1.6 1.2 2.4 2 2.8c-.6-3.5.2-6.5 1.5-9z",
  climb: "M3 20h4v-4h4v-4h4V8h4V4M15 4h4v4",
  burst: "M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22M5 5l2.4 2.4M16.6 16.6L19 19M19 5l-2.4 2.4M7.4 16.6L5 19",
  bounce: "M2 5l7 13 5-10 4.5 8M19 11.5V17h-5.5",
  skewer: "M2 12h20M18 8.5l4 3.5-4 3.5M7 8a4 4 0 0 0 0 8M13 8a4 4 0 0 0 0 8",
  center: "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 1v6M12 17v6M1 12h6M17 12h6",
  again: "M3 8h15M14 4l4.5 4L14 12M6 16h15M17 12l4.5 4-4.5 4",
  forks: "M3 12h6l4-7h8M9 12h12M9 12l4 7h8",
  soft: "M12 3l8 3v6c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6zM12.8 6.5L9 12.5h3.5L11 17.5",
  stun: "M5 5h14v14H5zM9 9v6M12 9v6M15 9v6",
  stack: "M8 3c.6 2.5 3.5 3.5 3.5 6.5a3.5 3.5 0 0 1-7 0C4.5 7 7 6 8 3zM16 3c.6 2.5 3.5 3.5 3.5 6.5a3.5 3.5 0 0 1-7 0C12.5 7 15 6 16 3zM12 12c.6 2.5 3.5 3.5 3.5 6a3.5 3.5 0 0 1-7 0c0-2.5 2.5-3.5 3.5-6z",
  leap: "M7 9c.7 3 4 4 4 7.5a4 4 0 0 1-8 0C3 13.5 6 12 7 9zM10 7c3-4 7-4 9 0M19.5 2.5V7H15M18 12c.5 2 2.5 2.8 2.5 5a2.5 2.5 0 0 1-5 0c0-2 1.8-3 2.5-5z",
  tar: "M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M7 16v4M13 17v4M18 16v3",
  turn: "M20 12a8 8 0 1 1-2.6-5.9M18 2v4.5h-4.5M12 12l4-3",
  pull: "M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M2 2l5.5 5.5M7.5 3.5v4h-4M22 2l-5.5 5.5M16.5 3.5v4h4M2 22l5.5-5.5M7.5 20.5v-4h-4M22 22l-5.5-5.5M16.5 20.5v-4h4",
  crack: "M12 2l9 5v10l-9 5-9-5V7zM13 2.5l-3 6 4 3-4 4 2 6",
  cluster: "M12 4a3 3 0 1 0 0 6a3 3 0 1 0 0-6M6 14a3 3 0 1 0 0 6a3 3 0 1 0 0-6M18 14a3 3 0 1 0 0 6a3 3 0 1 0 0-6",
  deep: "M5 21V9l2.5-5L10 9v12zM14 21V9l2.5-5L19 9v12zM2 21h20",
  hole: "M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 4c6 0 9 4 9 8M12 20c-6 0-9-4-9-8M21 12c0 5-4 9-8 9.5M3 12c0-5 4-9 8-9.5",
};

/** What all of them can have, in the order of `Stats`. The line is another one for the makes where the same step does something else. */
const STATS = [
  ["Heavier hits", "+25% damage", "damage"],
  ["Quick hands", ["+15% fire rate", "+15% charging speed", "+15% fire rate", "+15% fire rate", "+15% loading speed"], "rate"],
  ["Sharp eye", "+20% crit chance", "chance"],
  ["Cruel crits", "+50% crit damage", "crit"],
  ["One more", ["Another round each time", "Another shot next to it", "Another bolt each time", "Another stream of fire", ""], "shots"],
  ["Straight through", "Goes through one more enemy", "pierce"],
  ["Wider", ["Rounds hit all around them", "A 25% wider shot", "Bolts hit all around them", "25% wider flames", "A 25% larger blast"], "area"],
];
/** What only one make has, in the order of its `Path`: the name, the line for the first step, that for all others, and the sign. */
const PATHS = [
  [["Zeroed in", "+3% crit chance for each hit in a row", null, "climb"], ["Hot rounds", "Crits explode", "Crits explode wider", "burst"], ["Ricochet", "Rounds bounce to one more enemy", null, "bounce"]],
  [["Skewer", "+25% damage for each enemy it went through", null, "skewer"], ["Dead center", "Double damage to weak spots", "Even more damage to weak spots", "center"], ["Double shot", "One more shot for each charge", null, "again"]],
  [["Forks", "Jumps to two more enemies", null, "forks"], ["Conductor", "Whoever is shocked takes 20% more from every gun", null, "soft"], ["Stun", "Whoever is shocked can't move for half a second", "Stuns for longer", "stun"]],
  [["Sticky fire", "Three more flames burn on each enemy", null, "stack"], ["Wildfire", "Whoever dies burning sets others alight", "Fire leaps further", "leap"], ["Tar", "Whoever burns is slower", "Even slower", "tar"]],
];
const CANNONS = [["Turntable", null, null, "turn"], ["Undertow", "Blasts pull enemies together", "Pulls from further away", "pull"], ["Cracked open", "Bosses that are hit take 25% more from every gun", null, "crack"], ["Cluster", "Bursts into three small blasts", "Three more small blasts", "cluster"], ["Deep magazine", "One more shot in each load", null, "deep"]];
/** Seconds for a full turn of the cannon. */
const TURNS = [12, 8, 6, 4];
const FULLS = [["Shredder", "Never gets hot. Each crit makes it faster", "gatling"], ["Sunburst", "Everything it goes through catches fire", "rail"], ["Tempest", "Every shocked kill sets off another chain", "lightning"], ["Furnace", "Fire all around the ship", "flames"], ["Black hole", "The last shot of each load pulls everything in", "hole"]];
const MOUNTS = ["gatling", "rail", "lightning", "flames"];

/** `rank` is 0 for a common one, 1 for a rare one and 2 for full power. `steps` is how far this path is, and `more` how far the card takes it. Those that aren't on a path have neither. */
export function gunCard(card, { guns, cannon }) {
  const weapon = Math.floor(card / 1000), isCannon = weapon === CANNON, make = isCannon ? MAKES.length : Math.floor(card / 100) % 10, what = card % 100;
  const all = isCannon ? cannon.steps : (guns[weapon]?.paths[make].steps ?? [0, 0, 0]), steps = sum(all), called = MAKES[make]?.name ?? "";
  const place = isCannon ? "Main cannon" : `${WEAPONS[weapon]} gun`, of = isCannon ? place : `${WEAPONS[weapon]} ${called.toLowerCase()}`;
  if (what === MOUNT) return { name: called, line: MAKES[make].line, rank: 1, sign: SIGNS[MOUNTS[make]], place, steps, more: 1, most: FULL_AFTER };
  if (what === FULL) return { name: FULLS[make][0], line: FULLS[make][1], rank: 2, sign: SIGNS[FULLS[make][2]], place: of, steps, more: 0, most: FULL_AFTER };
  if (what < OWN) {
    const [name, line, sign] = STATS[what];
    return { name, line: Array.isArray(line) ? line[make] : line, rank: 0, sign: SIGNS[sign], place: of };
  }
  const k = what - OWN, [name, first, later, sign] = (isCannon ? CANNONS : PATHS[make])[k], line = isCannon && !k ? `A full turn in ${TURNS[Math.min(all[0] + 1, 3)]} seconds, not ${TURNS[all[0]]}` : all[k] ? (later ?? first) : first;
  return { name, line, rank: 1, sign: SIGNS[sign], place: of, steps, more: 1, most: FULL_AFTER };
}
