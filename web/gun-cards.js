// How the cards for our guns and for the cannon read. Which of them come, and what a number stands for, is in `live/gun_cards.blood`, and what each step gives is in `live/guns.blood` and `live/cannon.blood`: change the numbers here with those.

import { MAKES, RAIL, looksOf } from "./guns.js";
import { COMMON, EPIC, LEGENDARY, RARE, meters, percent, seconds } from "./upgrades.js";

const WEAPONS = ["Upper", "Lower"], CANNON = 2, SHOTS = 4, OWN = 10, FULL = 20, MOUNT = 30;
/** After so many steps on a path, full power can turn up: `FULL_GUN_AFTER` in Blood. */
export const FULL_AFTER = 8;
/** After so many, it changes, and does more damage: `CHANGES`, `CHANGED_POWER` and `FULL_POWER`, by its grade. */
export const CHANGES = 3;
const POWERS = [0, 25, 75];
const sum = (all) => all.reduce((a, b) => a + b, 0);

/** How much damage it does, in percent of what it does when it is new. */
const power = (steps, grade) => percent(100 + 25 * steps + POWERS[grade]);
/** How far around it a hit of the Gatling goes off, with so many steps of the coals, which only count for crits, and of the bloom. */
const around = (coals, bloom) => Math.max(coals && (4 + 2 * coals) * (1 + bloom / 4), bloom && 1.5 + 1.5 * bloom);
/** Of a load of the cannon, in seconds. */
const loading = (n) => seconds(Math.max(Math.floor(18000 / (100 + 15 * n)), 30) / 20);
const count = (first, more = 1) => (n) => String(first + more * n);
const rate = (n, { grade }) => percent(100 + 15 * n + (grade.make === RAIL && grade.now ? 25 : 0));

/** What all of them can have, in the order of `Stats`: the name, the picture, what it is about, and how much of that there is after `n` steps. With several of the last two, it is something else for each make, and for the cannon after them. */
const STATS = [
  ["The Hammer", "hammer", "Damage", (n, { grade }) => power(n, grade.now)],
  ["The Juggler", "juggler", ["Fire rate", "Charging speed", "Fire rate", "Fire rate", "Time to load"], [rate, rate, rate, rate, loading]],
  ["The Seer", "seer", "Crit chance", (n) => percent(5 + 20 * n)],
  ["The Executioner", "executioner", "Damage of a crit", (n) => percent(200 + 50 * n)],
  ["The Twins", "twins", ["Rounds each time", "Shots next to each other", "Bolts each time", "Streams of fire", ""], count(1)],
  ["The Needle", "needle", "Enemies that each shot goes through", count(0)],
  ["The Bloom", "bloom", ["How far around them rounds hit", "Width of the shot", "How far around them bolts hit", "Size of the flames", "How far the blast reaches"], [(n) => meters(around(0, n)), (n) => percent(100 + 25 * n), (n) => meters(3 * n), (n) => percent(100 + 15 * n), (n, { grade }) => meters((grade.now ? 13 : 10) * (1 + n / 4))]],
];
/** What only one make has, in the order of its `Path`: the name, the picture, what it is about, and how much of that there is after `n` steps. */
const PATHS = [
  [["The Hunter", "hunter", "Crit chance for each hit in a row", (n) => percent(3 * n)], ["The Coals", "coals", "Crits explode, this far around", (n, { stats }) => meters(around(n, stats.area))], ["The Fool", "fool", "Bounces of each round", count(0)]],
  [["The Skewer", "skewer", "Extra damage for each enemy it went through", (n) => percent(25 * n)], ["The Heart", "heart", "Damage to weak spots", (n) => percent(100 + 100 * n)], ["The Echo", "echo", "Shots for each charge", count(1)]],
  [["The Tree", "tree", "Enemies that each bolt hits", count(3, 2)], ["The Crown", "crown", "Extra damage from every gun to who is shocked", (n) => percent(20 * n)], ["The Hanged Man", "hanged", "Whoever is shocked can't move for", (n) => seconds(n && Math.min(4 + 6 * n, 40) / 20)]],
  [["The Candles", "candles", "Flames that burn on each enemy", count(1, 3)], ["The Devil", "devil", "Whoever dies burning sets others alight, this far around", (n) => meters(n && 9 + 4 * n)], ["The Mire", "mire", "Speed of whoever burns", (n) => percent(100 / (1 + n))]],
];
const CANNONS = [["The Carousel", "carousel", "Time for a full turn", (n) => seconds([12, 8, 6, 4][Math.min(n, 3)])], ["The Whirlpool", "whirlpool", "Blasts pull enemies together, from this far", (n) => meters(n && 22 + 7 * n)], ["The Breaker", "breaker", "Extra damage from every gun to bosses it hit", (n) => percent(25 * n)], ["The Seeds", "seeds", "Small blasts out of each large one", (n) => String(Math.min(3 * n, 24))], ["The Well", "well", "Shots in each load", count(3)]];
const FULLS = [["Death", "Never gets hot. Each crit makes it faster", "reaper"], ["Judgement", "Crosses the whole screen and comes back", "judgement"], ["The Tempest", "Every shocked kill sets off another chain", "tempest"], ["The Sun", "Fire all around the ship", "sun"], ["The World", "The last shot of each load opens a black hole", "world"]];
const MOUNTS = [["The Choir", "choir"], ["The Emperor", "emperor"], ["The Magician", "magician"], ["The Dragon", "dragon"]];
/** The place of each picture in the deck, after those of the ship and the crew. */
const DECK = [...MOUNTS.map((card) => card[1]), ...[...STATS, ...PATHS.flat(), ...CANNONS].map((card) => card[1]), ...FULLS.map((card) => card[2])], BEFORE = 17;
const picture = (art) => ({ art, number: BEFORE + DECK.indexOf(art) + 1 });

/** `rank` is common for what every make can have, rare for a step on its own path, epic for one more shot each time and for the step that changes the gun, and legendary for full power. `place` is which make it is for, wherever our guns of that make are, `sign` the picture of that, and `note` says if there is none now. `changes` is what it makes of what: `{ from, to }`, and `of` if that isn't what the line says.
 * `steps` is how far this path is, and `more` how far the card takes it. Those that aren't on a path have neither. All of it is what the guns can do themselves, without what whoever is at one has learned. */
export function gunCard(card, { guns, arms, cannon }) {
  const isCannon = Math.floor(card / 1000) === CANNON, make = isCannon ? MAKES.length : Math.floor(card / 100) % 10, what = card % 100;
  const arm = isCannon ? cannon : arms[make], { steps: all, grade, stats } = arm, steps = sum(all), of = { stats, grade: { make, now: grade } }, isMount = what === MOUNT;
  // What isn't on the ship now can be, from the gun itself (`web/swap.js`).
  const at = { place: isCannon ? "Main cannon" : MAKES[make].name, sign: looksOf(make, grade), note: isCannon || isMount || guns.some((gun) => gun.make === make) ? "" : "Not mounted now" }, damage = (next) => ({ of: "Damage", from: power(stats.damage, grade), to: power(stats.damage, next) });
  const change = (is, n) => ({ from: is(n, of), to: is(n + 1, of) });
  if (what === FULL) return { ...at, name: FULLS[make][0], line: FULLS[make][1], changes: [damage(2)], rank: LEGENDARY, ...picture(FULLS[make][2]), steps, more: 0, most: FULL_AFTER };
  if (what < OWN) {
    const [name, art, line, is] = STATS[what], one = (each) => (Array.isArray(each) ? each[make] : each);
    return { ...at, name, line: one(line), changes: [change(one(is), Object.values(stats)[what])], rank: what === SHOTS ? EPIC : COMMON, ...picture(art) };
  }
  // Whoever chooses what a gun becomes gets the first step of that path with it.
  const k = isMount ? 0 : what - OWN, [name, art, line, is] = (isCannon ? CANNONS : PATHS[make])[k], own = change(is, all[k]);
  const isChange = steps + 1 === CHANGES && !grade, changes = [isMount ? { of: line, ...own } : own, ...(isChange ? [damage(1)] : [])];
  const says = isMount ? { name: MOUNTS[make][0], line: MAKES[make].line, ...picture(MOUNTS[make][1]) } : { name, line, ...picture(art) };
  return { ...at, ...says, changes, rank: isChange ? EPIC : RARE, steps, more: 1, most: FULL_AFTER };
}
/** What all the cards are for: at first, what one of the guns is going to be, and later anything that shoots. */
export const gunTitle = ([card]) => (card % 100 === MOUNT ? `${WEAPONS[Math.floor(card / 1000)]} gun` : "For the guns");
