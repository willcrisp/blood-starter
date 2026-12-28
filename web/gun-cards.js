// How the cards for our guns and for the cannon read. Which of them come, and what a number stands for, is in `live/gun_cards.blood`, and what each step gives is in `live/guns.blood` and `live/cannon.blood`: change the numbers here with those.

import { MAKES } from "./guns.js";

const WEAPONS = ["Upper", "Lower"], CANNON = 2, OWN = 10, FULL = 20, MOUNT = 30;
/** After so many steps on a path, full power can turn up: `FULL_GUN_AFTER` in Blood. */
export const FULL_AFTER = 8;
const sum = (all) => all.reduce((a, b) => a + b, 0);

/** What all of them can have, in the order of `Stats`: the name, the line, and the picture. The line is another one for the makes where the same step does something else. */
const STATS = [
  ["The Hammer", "+25% damage", "hammer"],
  ["The Juggler", ["+15% fire rate", "+15% charging speed", "+15% fire rate", "+15% fire rate", "+15% loading speed"], "juggler"],
  ["The Seer", "+20% crit chance", "seer"],
  ["The Executioner", "+50% crit damage", "executioner"],
  ["The Twins", ["Another round each time", "Another shot next to it", "Another bolt each time", "Another stream of fire", ""], "twins"],
  ["The Needle", "Goes through one more enemy", "needle"],
  ["The Bloom", ["Rounds hit all around them", "A 25% wider shot", "Bolts hit all around them", "25% wider flames", "A 25% larger blast"], "bloom"],
];
/** What only one make has, in the order of its `Path`: the name, the line for the first step, that for all others, and the picture. */
const PATHS = [
  [["The Hunter", "+3% crit chance for each hit in a row", null, "hunter"], ["The Coals", "Crits explode", "Crits explode wider", "coals"], ["The Fool", "Rounds bounce to one more enemy", null, "fool"]],
  [["The Skewer", "+25% damage for each enemy it went through", null, "skewer"], ["The Heart", "Double damage to weak spots", "Even more damage to weak spots", "heart"], ["The Echo", "One more shot for each charge", null, "echo"]],
  [["The Tree", "Jumps to two more enemies", null, "tree"], ["The Crown", "Whoever is shocked takes 20% more from every gun", null, "crown"], ["The Hanged Man", "Whoever is shocked can't move for half a second", "Stuns for longer", "hanged"]],
  [["The Candles", "Three more flames burn on each enemy", null, "candles"], ["The Devil", "Whoever dies burning sets others alight", "Fire leaps further", "devil"], ["The Mire", "Whoever burns is slower", "Even slower", "mire"]],
];
const CANNONS = [["The Carousel", null, null, "carousel"], ["The Whirlpool", "Blasts pull enemies together", "Pulls from further away", "whirlpool"], ["The Breaker", "Bosses that are hit take 25% more from every gun", null, "breaker"], ["The Seeds", "Bursts into three small blasts", "Three more small blasts", "seeds"], ["The Well", "One more shot in each load", null, "well"]];
/** Seconds for a full turn of the cannon. */
const TURNS = [12, 8, 6, 4];
const FULLS = [["Death", "Never gets hot. Each crit makes it faster", "reaper"], ["Judgement", "Crosses the whole screen and comes back", "judgement"], ["The Tempest", "Every shocked kill sets off another chain", "tempest"], ["The Sun", "Fire all around the ship", "sun"], ["The World", "The last shot of each load opens a black hole", "world"]];
const MOUNTS = [["The Choir", "choir"], ["The Emperor", "emperor"], ["The Magician", "magician"], ["The Dragon", "dragon"]];
/** The place of each picture in the deck, after those of the ship and the crew. */
const DECK = [...MOUNTS, ...STATS, ...PATHS.flat(), ...CANNONS, ...FULLS].map((card) => card.at(-1)), BEFORE = 17;
const picture = (art) => ({ art, number: BEFORE + DECK.indexOf(art) + 1 });

/** `rank` is 0 for a common one, 1 for a rare one and 2 for full power. `steps` is how far this path is, and `more` how far the card takes it. Those that aren't on a path have neither. */
export function gunCard(card, { guns, cannon }) {
  const weapon = Math.floor(card / 1000), isCannon = weapon === CANNON, make = isCannon ? MAKES.length : Math.floor(card / 100) % 10, what = card % 100;
  const all = isCannon ? cannon.steps : (guns[weapon]?.paths[make].steps ?? [0, 0, 0]), steps = sum(all), called = MAKES[make]?.name ?? "";
  const place = isCannon ? "Main cannon" : `${WEAPONS[weapon]} gun`, of = isCannon ? place : `${WEAPONS[weapon]} ${called.toLowerCase()}`;
  if (what === MOUNT) return { name: MOUNTS[make][0], line: MAKES[make].line, rank: 1, ...picture(MOUNTS[make][1]), place: `${place}: ${called}`, steps, more: 1, most: FULL_AFTER };
  if (what === FULL) return { name: FULLS[make][0], line: FULLS[make][1], rank: 2, ...picture(FULLS[make][2]), place: of, steps, more: 0, most: FULL_AFTER };
  if (what < OWN) {
    const [name, line, art] = STATS[what];
    return { name, line: Array.isArray(line) ? line[make] : line, rank: 0, ...picture(art), place: of };
  }
  const k = what - OWN, [name, first, later, art] = (isCannon ? CANNONS : PATHS[make])[k], line = isCannon && !k ? `A full turn in ${TURNS[Math.min(all[0] + 1, 3)]} seconds, not ${TURNS[all[0]]}` : all[k] ? (later ?? first) : first;
  return { name, line, rank: 1, ...picture(art), place: of, steps, more: 1, most: FULL_AFTER };
}
