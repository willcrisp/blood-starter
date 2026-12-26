// What can be made better about the ship and its crew: the words and the signs for the cards. The rules are in `live/fit.blood`, and the order here is that of its numbers.

/** How many steps on a path it takes until its last one, at full power, can turn up. */
export const FULL_AFTER = 5;
export const AFTERBURNER = 3, SHIELD = 4;

/** `line` gets how many steps the card is worth. `rank` is 0 for what makes a number larger, 1 for what is new, and 2 for full power. */
const UPGRADES = [
  { name: "Sharper turns", line: (n) => `The ship turns ${15 * n}% faster`, rank: 0, sign: "M5 19V12a6 6 0 0 1 6-6h8M15 2l4 4-4 4" },
  { name: "Stronger engines", line: (n) => `+${20 * n}% push and brakes`, rank: 0, sign: "M20 6h-7l-3 6 3 6h7zM10 9l-7 3 7 3" },
  { name: "Scrap magnet", line: (n) => `Pulls in scrap from ${40 * n}% further away`, rank: 0, sign: "M5 4v8a7 7 0 0 0 14 0V4h-4v8a3 3 0 0 1-6 0V4zM5 8h4M15 8h4" },
  { name: "Afterburner", line: () => "At the helm, click to dash and burn what is behind", rank: 2, sign: "M21 5l-9 7 9 7M14 5l-9 7 9 7M8 9l-6 3 6 3" },
  { name: "Shields", line: (n) => (n > 1 ? `Stop ${n} more hits` : "Stop one more hit"), rank: 0, sign: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z" },
  { name: "Quick shields", line: (n) => `They charge ${40 * n}% faster`, rank: 0, sign: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM13 7l-4 6h5l-3 5" },
  { name: "Shockwave", line: () => "When the shields break, they throw the swarm back", rank: 2, sign: "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M6 6a8.5 8.5 0 0 0 0 12M18 6a8.5 8.5 0 0 1 0 12M3 3a13 13 0 0 0 0 18M21 3a13 13 0 0 1 0 18" },
  { name: "Thicker hull", line: (n) => `+${150 * n} hull`, rank: 0, sign: "M4 5h16v6H4zM4 13h16v6H4zM8 8h.01M16 8h.01M8 16h.01M16 16h.01" },
  { name: "Self repair", line: (n) => `The hull heals ${n} more each second`, rank: 1, sign: "M12 5v14M5 12h14" },
  { name: "Lifesteal", line: (n) => (n > 1 ? "Damage you do heals the hull, twice as much" : "Damage you do heals the hull"), rank: 1, sign: "M12 21C6 16 3 13 3 9a4.5 4.5 0 0 1 9-1.500A4.5 4.5 0 0 1 21 9c0 4-3 7-9 12zM12 11v5M9.5 13.500h5" },
  { name: "Victory feast", line: (n) => `Each boss you beat heals ${150 * n}`, rank: 1, sign: "M7 4h10v5a5 5 0 0 1-10 0zM7 5H3c0 4 2 5 4 5M17 5h4c0 4-2 5-4 5M12 14v4M8 20h8" },
  { name: "Twice burnt", line: () => "Once, the lost ship comes back with half its hull", rank: 2, sign: "M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z" },
  { name: "Quick feet", line: (n) => `The crew runs ${12 * n}% faster`, rank: 0, sign: "M4 6l6 6-6 6M12 6l6 6-6 6" },
  { name: "Strong arms", line: (n) => `Crates fly ${25 * n}% further`, rank: 0, sign: "M3 17c3-9 11-12 16-8M15 3.500l4.5 5.5-6.5 1.500M3 21h6" },
  { name: "Quick repairs", line: (n) => (n > 1 ? "Two more people's worth of repairs" : "One more person's worth of repairs"), rank: 0, sign: "M14.7 6.3a5 5 0 0 1 6-3.6l-3.2 3.2.6 2 2 .6 3.2-3.2a5 5 0 0 1-6.6 5.7L8 19.700a2.6 2.6 0 0 1-3.7-3.700l8.7-8.700z" },
  { name: "More foam", line: (n) => `One more filling in each extinguisher${n > 1 ? ", twice" : ""}`, rank: 0, sign: "M9 8h6v13H9zM10 8V5h4v3M14 5h5l2 2M9 13h6" },
  { name: "Sprinklers", line: () => "Fires slowly go out by themselves", rank: 2, sign: "M6 4h12M12 4v4M8 8h8M8 12l-2 3M12 12v4M16 12l2 3M5 19l-1 2M12 19v2M19 19l1 2" },
];
/** The first and the last of each path, as `PATHS` in live/fit.blood. */
const PATHS = [{ name: "Engines", first: 0, full: 3 }, { name: "Shields", first: 4, full: 6 }, { name: "Hull", first: 7, full: 11 }, { name: "Crew", first: 12, full: 16 }];

/** What a card for the ship or the crew says. `steps` is how far its path is already, out of `FULL_AFTER`, and `more` how many the card adds to that. */
export function fitCard(card, { fit }) {
  const upgrade = Math.floor(card / 10), more = card % 10, { name, line, rank, sign } = UPGRADES[upgrade], path = PATHS.find(({ full }) => upgrade <= full);
  return { name, line: line(more), rank: Math.max(rank, more > 1 ? 1 : 0), sign, place: path.name, steps: fit.steps.slice(path.first, path.full).reduce((a, b) => a + b, 0), more: rank === 2 ? 0 : more, times: more };
}
