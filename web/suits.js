// Each of our weapons has a suit, as in a deck of cards: a symbol, and the shape that the pictures on its cards have. The same symbol is on its cards, on the gun itself, where one chooses what a gun is, and next to the name of a boss that it is good against. What gets through whose armor is `through` in `live/armor.blood`.

const NS = "http://www.w3.org/2000/svg";
/** The symbols, in the order of `Make` in live/guns.blood, and then the cannon: filled lines in a square of 24 by 24. What is inside is cut out. */
export const SUITS = [
  // Six barrels around an axle
  "M12 .8a11.2 11.2 0 1 0 0 22.4a11.2 11.2 0 1 0 0-22.4" + [0, 1, 2, 3, 4, 5].map((i) => `M${(12 + 6.6 * Math.sin((i * Math.PI) / 3)).toFixed(2)} ${(9.6 - 6.6 * Math.cos((i * Math.PI) / 3)).toFixed(2)}a2.4 2.4 0 1 0 0 4.8a2.4 2.4 0 1 0 0-4.8`).join("") + "M12 10.4a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 1 0 0-3.2",
  // A lance
  "M12 0l4.2 8.6-2.2-.9V14h4.8v3H14v7h-4v-7H5.2v-3H10V7.7l-2.2.9z",
  "M15.5 0L3 14h6.6L7 24 21 9.2h-7.2L18.5 0z",
  "M12.6 0c.8 5.4 8.4 8 8.4 15.2A9 9 0 0 1 3 15c0-4.2 2.4-6.4 4-9.6.7 2 1.5 3.2 2.7 4C9.3 5.8 10.6 2.4 12.6 0zM12.2 12c-.6 2.6-3.2 3.6-3.2 6.2a3.1 3.1 0 0 0 6.2 0c0-2.6-2.4-3.6-3-6.2z",
  // One heavy shell
  "M12 0c4 2.8 6 6.6 6 11.5H6C6 6.6 8 2.8 12 0zM6 13.5h12V19H6zM4.5 21h15v3h-15z",
];
export const CANNON_SUIT = 4;
/** Those that do well against bosses that come at their time, which are heavy, and against the guards of places, which are medium. The other two are for what breaks a shield: `light` is what every gun gets through, and `mouth` that of a maw. Lightning isn't there, for it only holds them. */
export const GOOD = { heavy: [1, 4], medium: [1, 0, 4], light: [0, 3, 2], mouth: [CANNON_SUIT] };

const around = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
const polygon = (points) => `polygon(${points.map((point) => point.map((part) => `${part.toFixed(1)}%`).join(" ")).join()})`;
/** Mirrors the left half of a shape, from the top down. */
const both = (left) => polygon([...left, ...left.map(([x, y]) => [100 - x, y]).reverse()]);
/** The shape of their pictures, as `clip-path`: cut corners, a lance's point, a jagged edge, a flame, and the mouth of a cannon. */
export const FRAMES = [
  both([[24, 0], [0, 18], [0, 82], [24, 100]]),
  both([[50, 0], [6, 16], [0, 24], [0, 100]]),
  both([[8, 0], [0, 17], [7, 17], [0, 34], [7, 34], [0, 51], [7, 51], [0, 68], [7, 68], [0, 85], [7, 85], [2, 100]]),
  both([...around(12, (t) => [50 - 50 * (0.45 * t + 0.55 * t * t * (3 - 2 * t)), 28 * t]), ...around(8, (t) => [22 * (1 - Math.cos((t * Math.PI) / 2)), 82 + 18 * Math.sin((t * Math.PI) / 2)])]),
  both([...around(16, (t) => [50 - 50 * Math.sin((t * Math.PI) / 2), 37.5 * (1 - Math.cos((t * Math.PI) / 2))]), [0, 100]]),
];

/** A symbol for the page. */
export function suit(n) {
  const svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "suit");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", SUITS[n]);
  path.setAttribute("fill-rule", "evenodd");
  svg.append(path);
  return svg;
}

const paths = SUITS.map((line) => new Path2D(line));
/** Draws a symbol on a dark plate, `size` across, with its middle at a place. */
export function drawSuit(c, n, x, y, size) {
  c.save();
  c.translate(x, y);
  c.fillStyle = "#0b0c0fe0";
  c.strokeStyle = "#eadccb";
  c.lineWidth = size * 0.07;
  c.beginPath();
  c.arc(0, 0, size * 0.78, 0, 7);
  c.fill();
  c.stroke();
  c.scale(size / 24, size / 24);
  c.translate(-12, -12);
  c.fillStyle = "#f4e8d6";
  c.fill(paths[n], "evenodd");
  c.restore();
}
