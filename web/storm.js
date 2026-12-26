// The storm around everything: a wall of burning gas, on the map and outside of the ship. How near it is and what it does is in `live/storm.blood`, how it should look in docs/look.md.
// It is violet and white, which nothing else in the game is, so that nobody takes it for anything warm.

/** Its color, for `rgb()`. */
export const VIOLET = "168 74 255";
/** How far in there it still gets darker. */
const BURNT = "#12071c";

/** How far a place in space is from the storm. Below 0, it is in there. `reach` is how far the storm is from the middle. */
export const gapTo = (reach, { x, y }) => reach - Math.hypot(x, y);

/** Cuts to a box `[left, top, right, bottom]` and gives the part of the ring in it, as angles from its middle, or nothing if its light doesn't get there. */
function partOf(c, reach, [left, top, right, bottom]) {
  const AHEAD = 110, nearest = Math.hypot(Math.max(left, 0, -right), Math.max(top, 0, -bottom)), corners = [[left, top], [right, top], [right, bottom], [left, bottom]], furthest = Math.max(...corners.map(([px, py]) => Math.hypot(px, py)));
  if (furthest < reach - AHEAD) return null;
  c.beginPath();
  c.rect(left, top, right - left, bottom - top);
  c.clip();
  // Its light goes ahead of it.
  const light = c.createRadialGradient(0, 0, Math.max(0, reach - AHEAD), 0, 0, Math.max(1, reach * 1.02));
  [[0, 0], [0.7, 0.18], [1, 0.5]].forEach(([at, alpha]) => light.addColorStop(at, `rgb(${VIOLET} / ${alpha})`));
  c.fillStyle = light;
  c.fillRect(left, top, right - left, bottom - top);
  if (nearest === 0) return [-Math.PI, Math.PI];
  const middle = Math.atan2((top + bottom) / 2, (left + right) / 2);
  const turns = corners.map(([px, py]) => Math.atan2(py, px) - middle).map((turn) => Math.atan2(Math.sin(turn), Math.cos(turn)));
  return [middle + Math.min(...turns) - 0.02, middle + Math.max(...turns) + 0.02];
}

/** The burning gas at the edge is a picture, painted once: `LONG` units along the ring, where it begins again, and `DEEP` units into it, of which the first `FRONT` are ahead of the edge. */
const LONG = 400, DEEP = 300, FRONT = 14, WIDE = 1024, HIGH = 768;
let gas = null;

/** Paints that picture, which takes a moment, so better before anyone needs it. */
export function paintStorm() {
  if (gas) return gas;
  let seed = 11;
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ease = (t) => t * t * (3 - 2 * t);
  /** Soft noise around 0.5, that fits together at both sides. `cells` is how many of the largest there are in a row. */
  const noise = (cells) => {
    const out = new Float32Array(WIDE * HIGH);
    for (let n = cells, much = 0.5; n <= 256; n *= 2, much *= 0.55) {
      const cell = WIDE / n, rows = Math.ceil(HIGH / cell) + 2, grid = Float32Array.from({ length: n * rows }, dice);
      for (let y = 0; y < HIGH; y++) {
        const row = Math.floor(y / cell), ty = ease(y / cell - row);
        for (let x = 0; x < WIDE; x++) {
          const i = Math.floor(x / cell), tx = ease(x / cell - i), a = row * n + i, b = row * n + ((i + 1) % n);
          out[y * WIDE + x] += much * ((grid[a] * (1 - tx) + grid[b] * tx) * (1 - ty) + (grid[a + n] * (1 - tx) + grid[b + n] * tx) * ty - 0.5);
        }
      }
    }
    return out;
  };
  const cloud = noise(8), veins = noise(8), bend = noise(16);
  gas = Object.assign(document.createElement("canvas"), { width: WIDE, height: HIGH });
  const to = gas.getContext("2d"), image = to.createImageData(WIDE, HIGH), { data } = image;
  for (let y = 0; y < HIGH; y++) for (let x = 0; x < WIDE; x++) {
    const i = y * WIDE + x, back = (y / HIGH) * DEEP - FRONT + bend[i] * 26 + 3, part = Math.max(0, back) / (DEEP - FRONT);
    // Bright where two clouds press against each other
    const thread = Math.max(0, 1 - Math.abs(veins[i]) * 11) ** 2, fade = Math.max(0, 1 - part) ** 2.2, edge = Math.exp(-Math.max(0, back) / 5), lump = Math.max(0, 0.42 + cloud[i] * 1.7);
    const glow = fade * (0.12 + lump * 0.42 + thread * 0.5), pink = fade * Math.max(0, bend[i] + 0.12) * lump * 0.9;
    data[i * 4] = 18 + glow * 170 + pink * 130 + edge * 235;
    data[i * 4 + 1] = 7 + glow * 66 + thread * fade * 60 + pink * 30 + edge * 225;
    data[i * 4 + 2] = 28 + glow * 250 + pink * 60 + edge * 250;
    data[i * 4 + 3] = 255 * Math.min(1, Math.max(0, (back + 1.5) / 3)) * Math.min(1, (HIGH - y) / 60);
  }
  to.putImageData(image, 0, 0);
  return gas;
}

/** The storm as one sees it from the ship, in units of space, in a box `[left, top, right, bottom]`. The ring is around 0, 0. */
export function drawStorm(c, reach, box) {
  const [x, y] = [0, 0];
  c.save();
  const part = partOf(c, reach, box);
  if (part) {
    const [from, to] = part, picture = paintStorm(), COLUMNS = 16, slot = LONG / COLUMNS / 6400, cut = WIDE / COLUMNS;
    // Behind the picture, there is only dark gas.
    c.fillStyle = BURNT;
    c.beginPath();
    c.rect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
    c.arc(x, y, reach + 30, 0, Math.PI * 2, true);
    c.fill();
    // A column at a time, each turned a bit more than the last. They lie over each other by a bit, or one would see gaps.
    const wide = (reach + DEEP) * slot;
    for (let i = Math.floor(from / slot); i * slot < to; i++) {
      const angle = (i + 0.5) * slot, [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const [px, py] = [x + cos * reach, y + sin * reach];
      if (px + DEEP + wide < box[0] || px - DEEP - wide > box[2] || py + DEEP + wide < box[1] || py - DEEP - wide > box[3]) continue;
      c.save();
      c.translate(px, py);
      // Outwards is down in the picture, so along the ring it is the other way round.
      c.rotate(angle - Math.PI / 2);
      c.scale(-1, 1);
      c.drawImage(picture, (((i % COLUMNS) + COLUMNS) % COLUMNS) * cut, 0, cut, HIGH, -wide / 2, -FRONT, wide * 1.004, DEEP);
      c.restore();
    }
  }
  c.restore();
}

/** From how far away one sees it at all. A fast ship needs all of that to turn away. */
const NEAR = 1000;

/** How it glows on the screen of a ship that is near it, on its side, and how it comes in from all sides once the ship is in there. */
export function drawGlare(c, view, space, ship, now, still) {
  const far = Math.hypot(ship.x, ship.y) || 1, way = Math.atan2(ship.y, ship.x) - space.heading + view.lean, [dx, dy] = [Math.cos(way), Math.sin(way)], gap = gapTo(space.storm, ship), { width, height } = view;
  if (gap > NEAR || far < 1) return;
  const flicker = still ? 1 : 0.88 + 0.08 * Math.sin(now / 90) + 0.04 * Math.sin(now / 37);
  c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  if (gap < 0) {
    const much = Math.min(1, 0.45 - gap / 160), reach = Math.hypot(width, height) / 2, light = c.createRadialGradient(width / 2, height / 2, reach * 0.4, width / 2, height / 2, reach * 1.1);
    [`${VIOLET} / 0`, `${VIOLET} / 0.28`, "240 214 255 / 0.75"].forEach((color, i) => light.addColorStop(i / 2, `rgb(${color})`));
    c.globalAlpha = much * flicker;
    c.fillStyle = light;
  } else {
    const long = Math.abs(dx) * width + Math.abs(dy) * height, [x, y] = [width / 2 + (dx * long) / 2, height / 2 + (dy * long) / 2], deep = long * 0.4, light = c.createLinearGradient(x, y, x - dx * deep, y - dy * deep);
    [0.5, 0.15, 0].forEach((alpha, i) => light.addColorStop(i / 2, `rgb(${VIOLET} / ${alpha})`));
    c.globalAlpha = (1 - gap / NEAR) ** 2 * flicker;
    c.fillStyle = light;
  }
  c.fillRect(0, 0, width, height);
  c.globalAlpha = 1;
}
