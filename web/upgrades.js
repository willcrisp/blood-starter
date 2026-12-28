// What can be made better about the ship and its crew: the names, the words and the pictures for the cards. The rules are in `live/fit.blood`, and the order here is that of its numbers.

/** How many steps on a path it takes until its last one, at full power, can turn up. */
export const FULL_AFTER = 5;
/** How special a card is, which is its color. It says nothing about when it comes. */
export const COMMON = 0, RARE = 1, EPIC = 2, LEGENDARY = 3;
export const AFTERBURNER = 3, SHIELD = 4;

/** Numbers as a card shows them, rounded to what one can still tell apart. */
const short = (n) => String(Math.round(n * 10) / 10);
export const percent = (n) => `${n < 10 ? short(n) : Math.round(n)}%`;
export const seconds = (n) => `${short(n)} s`;
export const meters = (n) => `${short(n)} m`;

/** As in live/relics.blood: the relic that is one more hit for the shields. */
const LIVING_FOAM = 2;
/** The names are those of a deck of tarot. `line` is what a card is about, and `is` how much of it there is after `n` steps, so that a card can show what we have and what we would have. It gets the space too. What is new altogether has only a line that says what it does. `most` is how many steps there can be, if they end.
 * `rank` is `COMMON` for a number that we have already, `RARE` for a new way to heal, one more for a card that is worth two steps, and `LEGENDARY` for full power. `art` is the picture, `web/card-….webp`, which art/cards/cards.js draws. The numbers are those of live/fit.blood: change them together. */
const UPGRADES = [
  { name: "The Wheel", line: "How fast the ship turns", is: (n) => percent(100 + (14 / 0.95) * n), most: 5, rank: COMMON, art: "wheel" },
  { name: "The Chariot", line: "Push and brakes", is: (n) => percent(100 + 20 * n), rank: COMMON, art: "chariot" },
  { name: "The Lodestone", line: "How far the ship pulls in scrap", is: (n) => percent(100 + 40 * n), rank: COMMON, art: "lodestone" },
  { name: "The Comet", line: "At the helm, click to dash and burn what is behind", rank: LEGENDARY, art: "comet" },
  { name: "The Warden", line: "Hits that the shields stop", is: (n, { relic }) => String(n + (relic === LIVING_FOAM ? 1 : 0)), rank: COMMON, art: "warden" },
  { name: "The Halo", line: "Time to charge one shield", is: (n) => seconds(150 / (10 + 4 * n)), rank: COMMON, art: "halo" },
  { name: "The Bell", line: "When the shields break, they throw the swarm back", rank: LEGENDARY, art: "bell" },
  { name: "The Tower", line: "Most hull", is: (n, { fit }) => String(fit.mostHull + 150 * (n - fit.steps[7])), rank: COMMON, art: "tower" },
  { name: "The Surgeon", line: "Hull healed each second", is: String, rank: RARE, art: "surgeon" },
  { name: "The Leech", line: "Lifesteal from all damage we do", is: (n) => percent((100 / 15) * n), rank: RARE, art: "leech" },
  { name: "The Feast", line: "Hull healed by each beaten boss", is: (n) => String(150 * n), rank: RARE, art: "feast" },
  { name: "The Phoenix", line: "Once, the lost ship comes back with half its hull", rank: LEGENDARY, art: "phoenix" },
  { name: "The Messenger", line: "How fast the crew runs", is: (n) => percent(100 + 12 * n), most: 6, rank: COMMON, art: "messenger" },
  { name: "Strength", line: "How far crates fly", is: (n) => percent(100 + 25 * n), rank: COMMON, art: "strength" },
  { name: "The Smith", line: "Hull repaired each second at the station", is: (n) => String(20 + 10 * n), rank: COMMON, art: "smith" },
  { name: "Temperance", line: "How long an extinguisher lasts", is: (n) => percent(100 + 100 * n), rank: COMMON, art: "temperance" },
  { name: "The Rain", line: "Fires slowly go out by themselves", rank: LEGENDARY, art: "rain" },
];
/** The first and the last of each path, as `PATHS` in live/fit.blood. */
const PATHS = [{ name: "Engines", first: 0, full: 3 }, { name: "Shields", first: 4, full: 6 }, { name: "Hull", first: 7, full: 11 }, { name: "Crew", first: 12, full: 16 }];

/** What a card for the ship or the crew says. `place` is what it is for, `changes` what it changes: `{ from, to }`, and `of` for what comes along with the rest. `steps` is how far its path is already, out of `FULL_AFTER`, and `more` how many the card adds to that. */
export function fitCard(card, space) {
  const upgrade = Math.floor(card / 10), more = card % 10, { name, line, is, most = Infinity, rank, art } = UPGRADES[upgrade], path = PATHS.find(({ full }) => upgrade <= full), all = space.fit.steps, has = all[upgrade];
  return { name, line, changes: is ? [{ from: is(has, space), to: is(Math.min(has + more, most), space) }] : [], rank: rank === LEGENDARY ? rank : rank + (more > 1 ? 1 : 0), art, number: upgrade + 1, place: path.name, steps: all.slice(path.first, path.full).reduce((a, b) => a + b, 0), more: rank === LEGENDARY ? 0 : more, times: more };
}
