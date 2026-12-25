// What a card from the gun workstation says. This is only a stand-in until the weapons have their own paths, as in `live/gun_cards.blood`.

const GUNS = ["Upper gun", "Lower gun"], PARTS = 3;
const NAMES = [["Heavier rounds", "Faster spin", "Cooler barrels"], ["Heavier shot", "Quick charge", "Wider shot"], ["Stronger bolts", "Quick bolts", "More jumps"], ["Hotter flames", "Longer flames", "Wider flames"]];
const LINES = ["More damage", "Better at what it does", "Better at what it does"];
const SIGN = "M3 9h7v6H3zM10 10.5h11M10 13.5h11M5 15v4M8 15v4";

/** `rank` is 0 for a common one, 1 for a rare one and 2 for the best. */
export function gunCard(card, { guns }) {
  const k = Math.floor(card / PARTS), part = card % PARTS;
  return { name: NAMES[guns[k]?.make ?? 0][part], line: LINES[part], rank: 0, sign: SIGN, place: GUNS[k] ?? "" };
}
