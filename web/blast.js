// The blast of the star that blew up behind us: a ring that grows from it, on the star map and outside of the ship. How fast is in `live/mission.blood`, how it should look in docs/look.md.
// It is violet and white, which nothing else in the game is, so that nobody takes it for the warmth of a core or for the light of the Gate.

/** Its color, for `rgb()`. */
export const VIOLET = "168 74 255";

/** How far a place is ahead of the blast, in units of space. Below 0, it is in there. */
export const gapTo = ({ star, blast }, { x, y }) => Math.hypot(x - star.x, y - star.y) - blast;

/** What it leaves behind: hardly any light, and no stars. */
const BURNT = "#12071c";

/** Cuts to a box `[left, top, right, bottom]` and gives the part of the ring in it, as angles from its middle at `x`, `y`, or nothing if its light doesn't get there. */
function partOf(c, { x, y, reach }, [left, top, right, bottom], ahead) {
  const nearest = Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
  if (reach <= 0 || nearest > reach + ahead) return null;
  c.beginPath();
  c.rect(left, top, right - left, bottom - top);
  c.clip();
  // Its light goes ahead of it.
  const light = c.createRadialGradient(x, y, reach * 0.98, x, y, reach + ahead);
  [[0, 0.5], [0.3, 0.18], [1, 0]].forEach(([at, alpha]) => light.addColorStop(at, `rgb(${VIOLET} / ${alpha})`));
  c.fillStyle = light;
  c.fillRect(left, top, right - left, bottom - top);
  if (nearest === 0) return [-Math.PI, Math.PI];
  const middle = Math.atan2((top + bottom) / 2 - y, (left + right) / 2 - x);
  const turns = [[left, top], [right, top], [right, bottom], [left, bottom]].map(([px, py]) => Math.atan2(py - y, px - x) - middle).map((turn) => Math.atan2(Math.sin(turn), Math.cos(turn)));
  return [middle + Math.min(...turns) - 0.02, middle + Math.max(...turns) + 0.02];
}

/** The blast on the star map, in pixels. It bulges out like a cloud, in waves that roll slowly, with threads behind them. */
export function drawBlastMap(c, ring, box, now) {
  const { x, y, reach } = ring, time = now / 1000;
  c.save();
  const part = partOf(c, ring, box, 33);
  if (part) {
    const [from, to] = part, steps = Math.min(900, Math.ceil(((to - from) * reach) / 0.6));
    const trace = (back, sway, much) => {
      for (let i = 0; i <= steps; i++) {
        const angle = from + ((to - from) * i) / steps, a = angle * 4000;
        const far = reach - back + much * (2.7 * Math.abs(Math.sin(a / 47 + sway + time * 0.11)) + 1.4 * Math.abs(Math.sin(a / 17.3 - sway * 2 - time * 0.23)) + 0.5 * Math.abs(Math.sin(a / 6.1 + sway * 5 + time * 0.4)) - 2.4);
        c.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
      }
    };
    const inner = Math.max(0, reach - 100), body = c.createRadialGradient(x, y, inner, x, y, reach + 2);
    [[100, BURNT], [51, "#2a0e47"], [21, "#5a1f96"], [6.6, "#a44df0"], [2, "#dcb4ff"], [0, "#ffffff"]].forEach(([back, color]) => body.addColorStop(Math.max(0, 1 - back / (reach + 2 - inner)), color));
    c.fillStyle = body;
    c.beginPath();
    c.moveTo(x, y);
    trace(0, 0, 1);
    c.fill();
    c.globalCompositeOperation = "lighter";
    c.lineWidth = 0.6;
    [[4.2, 1.3, 1.5, 0.5], [9, 2.9, 2.2, 0.34], [15.6, 4.1, 3, 0.26], [25, 0.7, 4, 0.2], [38, 5.3, 5, 0.14]].forEach(([back, sway, much, alpha]) => {
      if (reach < back + 20) return;
      c.strokeStyle = `rgb(214 130 255 / ${alpha})`;
      c.beginPath();
      trace(back, sway, much);
      c.stroke();
    });
  }
  c.restore();
}

// ---- Outside of the ship ----

/** The burning gas behind the edge is a picture, painted once: `LONG` units along the ring, where it begins again, and `DEEP` units into it, of which the first `FRONT` are ahead of the edge. */
const LONG = 400, DEEP = 300, FRONT = 14, WIDE = 1024, HIGH = 768;
let gas = null;

/** Paints that picture, which takes a moment, so better before anyone needs it. */
export function paintBlast() {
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

/** The blast as one sees it from the ship, in units of space. */
export function drawBlast(c, ring, box) {
  const { x, y, reach } = ring;
  c.save();
  const part = partOf(c, ring, box, 110);
  if (part) {
    const [from, to] = part, picture = paintBlast(), COLUMNS = 16, slot = LONG / COLUMNS / 2400, cut = WIDE / COLUMNS;
    c.fillStyle = BURNT;
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, Math.max(0, reach - 30), from, to);
    c.fill();
    // A column at a time, each turned a bit more than the last. They lie over each other by a bit, or one would see gaps.
    const wide = (reach + FRONT) * slot;
    for (let i = Math.floor(from / slot); i * slot < to; i++) {
      const angle = (i + 0.5) * slot, [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const [px, py] = [x + cos * reach, y + sin * reach];
      if (px + DEEP + wide < box[0] || px - DEEP - wide > box[2] || py + DEEP + wide < box[1] || py - DEEP - wide > box[3]) continue;
      c.save();
      c.translate(px, py);
      c.rotate(angle + Math.PI / 2);
      c.drawImage(picture, (((i % COLUMNS) + COLUMNS) % COLUMNS) * cut, 0, cut, HIGH, -wide / 2, -FRONT, wide * 1.004, DEEP);
      c.restore();
    }
  }
  c.restore();
}
