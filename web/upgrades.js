// What can be made better about the ship and its crew: the names, the words and the pictures for the cards. The rules are in `live/fit.blood`, and the order here is that of its numbers.

/** How many steps on a path it takes until its last one, at full power, can turn up. */
export const FULL_AFTER = 5;
export const AFTERBURNER = 3, SHIELD = 4;

/** The names are those of a deck of tarot, as `line` says what a card does. It gets how many steps the card is worth. `rank` is 0 for what makes a number larger, 1 for what is new, and 2 for full power. `art` is the picture, `web/card-….webp`, which art/cards/cards.js draws. */
const UPGRADES = [
  { name: "The Wheel", line: (n) => `The ship turns ${15 * n}% faster`, rank: 0, art: "wheel" },
  { name: "The Chariot", line: (n) => `+${20 * n}% push and brakes`, rank: 0, art: "chariot" },
  { name: "The Lodestone", line: (n) => `Pulls in scrap from ${40 * n}% further away`, rank: 0, art: "lodestone" },
  { name: "The Comet", line: () => "At the helm, click to dash and burn what is behind", rank: 2, art: "comet" },
  { name: "The Warden", line: (n) => (n > 1 ? `The shields stop ${n} more hits` : "The shields stop one more hit"), rank: 0, art: "warden" },
  { name: "The Halo", line: (n) => `The shields charge ${40 * n}% faster`, rank: 0, art: "halo" },
  { name: "The Bell", line: () => "When the shields break, they throw the swarm back", rank: 2, art: "bell" },
  { name: "The Tower", line: (n) => `+${150 * n} hull`, rank: 0, art: "tower" },
  { name: "The Surgeon", line: (n) => `The hull heals ${n} more each second`, rank: 1, art: "surgeon" },
  { name: "The Leech", line: (n) => (n > 1 ? "Damage you do heals the hull, twice as much" : "Damage you do heals the hull"), rank: 1, art: "leech" },
  { name: "The Feast", line: (n) => `Each boss you beat heals ${150 * n}`, rank: 1, art: "feast" },
  { name: "The Phoenix", line: () => "Once, the lost ship comes back with half its hull", rank: 2, art: "phoenix" },
  { name: "The Messenger", line: (n) => `The crew runs ${12 * n}% faster`, rank: 0, art: "messenger" },
  { name: "Strength", line: (n) => `Crates fly ${25 * n}% further`, rank: 0, art: "strength" },
  { name: "The Smith", line: (n) => (n > 1 ? "Two more people's worth of repairs" : "One more person's worth of repairs"), rank: 0, art: "smith" },
  { name: "Temperance", line: (n) => `One more filling in each extinguisher${n > 1 ? ", twice" : ""}`, rank: 0, art: "temperance" },
  { name: "The Rain", line: () => "Fires slowly go out by themselves", rank: 2, art: "rain" },
];
/** The first and the last of each path, as `PATHS` in live/fit.blood. */
const PATHS = [{ name: "Engines", first: 0, full: 3 }, { name: "Shields", first: 4, full: 6 }, { name: "Hull", first: 7, full: 11 }, { name: "Crew", first: 12, full: 16 }];

/** What a card for the ship or the crew says. `steps` is how far its path is already, out of `FULL_AFTER`, and `more` how many the card adds to that. */
export function fitCard(card, { fit }) {
  const upgrade = Math.floor(card / 10), more = card % 10, { name, line, rank, art } = UPGRADES[upgrade], path = PATHS.find(({ full }) => upgrade <= full);
  return { name, line: line(more), rank: Math.max(rank, more > 1 ? 1 : 0), art, number: upgrade + 1, place: path.name, steps: fit.steps.slice(path.first, path.full).reduce((a, b) => a + b, 0), more: rank === 2 ? 0 : more, times: more };
}
