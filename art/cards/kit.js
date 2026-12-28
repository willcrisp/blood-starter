// What all pictures on the cards are made of: a few signs drawn as if they were cut into wood, and the game's own pictures, printed in the same few inks. A card is 240 wide and 320 high here.

export const WIDE = 240, HIGH = 320, SCALE = 2;
export const INK = "#0e0b0c", BONE = "#eadccb", RED = "#8e1f26", HOT = "#ff5a30", HOTTEST = "#ffe2b8", PALE = "#bfe9ff";
const TURN = Math.PI * 2;

/** Always the same for the same card, so that rendering again changes nothing. */
export function dice(seed) {
  let a = seed * 7919 + 13;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const sheet = () => Object.assign(document.createElement("canvas"), { width: WIDE * SCALE, height: HIGH * SCALE });
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** One of the game's pictures in ink: light parts in bone, dark ones cut out in lines, and what glows stays what it is. */
function engrave(from, { light = 1, tint = null }) {
  const c = from.getContext("2d"), image = c.getImageData(0, 0, from.width, from.height), d = image.data;
  const inks = { ink: rgb(INK), bone: rgb(BONE), dim: rgb("#8d8176"), red: rgb("#a3262d"), hot: rgb(HOT), hottest: rgb(HOTTEST), pale: rgb(PALE), tint: tint && rgb(tint) };
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 90) {
      d[i + 3] = 0;
      continue;
    }
    const [r, g, b] = [d[i], d[i + 1], d[i + 2]], n = i / 4, x = n % from.width, y = Math.floor(n / from.width);
    const l = (0.35 * r + 0.5 * g + 0.15 * b) * light, high = Math.max(r, g, b), full = high ? (high - Math.min(r, g, b)) / high : 0, line = (x + y) % 6;
    let to;
    if (high > 225 && full > 0.3 && r > b + 50) to = g > 170 ? inks.hottest : inks.hot;
    else if (high > 215 && b >= r) to = inks.pale;
    else if (inks.tint && l > 34) to = l > 118 ? inks.bone : l > 74 || line < 3 ? inks.tint : inks.ink;
    else if (full > 0.45 && r > b * 1.5 && r * light > 55) to = r * light > 95 || line < 4 ? inks.red : inks.ink;
    else if (l > 105) to = inks.bone;
    else if (l > 62) to = line < 4 ? inks.bone : inks.ink;
    else if (l > 36) to = line < 2 ? inks.dim : inks.ink;
    else to = inks.ink;
    [d[i], d[i + 1], d[i + 2], d[i + 3]] = [...to, 255];
  }
  c.putImageData(image, 0, 0);
}

/** What draws one card. `color` is the ink of its suit. */
export function press(pictures, seed, color) {
  const out = sheet(), c = out.getContext("2d"), random = dice(seed);
  c.scale(SCALE, SCALE);
  c.lineJoin = c.lineCap = "round";
  const g = {
    c, color, random, canvas: out,
    /** The sky: dark, and warmer behind what matters. */
    sky(x = 120, y = 140, glow = color, much = 0.5) {
      c.fillStyle = "#120d0f";
      c.fillRect(0, 0, WIDE, HIGH);
      const light = c.createRadialGradient(x, y, 10, x, y, 230);
      light.addColorStop(0, glow + Math.round(much * 255).toString(16).padStart(2, "0"));
      light.addColorStop(1, glow + "00");
      c.fillStyle = light;
      c.fillRect(0, 0, WIDE, HIGH);
      return g;
    },
    stars(n = 26) {
      for (let i = 0; i < n; i++) g.star(random() * WIDE, random() * HIGH, 0.7 + random() * 1.5, BONE, 4, 0.35);
      return g;
    },
    path(draw, fill, stroke = INK, width = 2) {
      c.beginPath();
      typeof draw === "string" ? 0 : draw(c);
      const shape = typeof draw === "string" ? new Path2D(draw) : undefined;
      if (stroke) [c.strokeStyle, c.lineWidth] = [stroke, width * (fill ? 2 : 1)], shape ? c.stroke(shape) : c.stroke();
      if (fill) (c.fillStyle = fill), shape ? c.fill(shape) : c.fill();
      return g;
    },
    /** Draws something else around its own middle, turned and larger. */
    at(x, y, draw, { size = 1, turn = 0, flip = false } = {}) {
      c.save();
      c.translate(x, y);
      c.rotate(turn * TURN);
      c.scale(flip ? -size : size, size);
      draw(g);
      c.restore();
      return g;
    },
    star(x, y, r, fill = BONE, points = 5, inner = 0.42, turn = 0) {
      return g.path((c) => {
        for (let i = 0; i < points * 2; i++) {
          const a = (i / points / 2 + turn - 0.25) * TURN, far = i % 2 ? r * inner : r;
          c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
        }
        c.closePath();
      }, fill, r > 4 ? INK : null, 1.5);
    },
    ring(x, y, r, stroke = BONE, width = 2, dash = []) {
      c.setLineDash(dash);
      g.path((c) => c.arc(x, y, r, 0, TURN), null, stroke, width);
      c.setLineDash([]);
      return g;
    },
    disc: (x, y, r, fill = BONE) => g.path((c) => c.arc(x, y, r, 0, TURN), fill),
    /** Light that goes out from a place: wedges, long and short in turn, straight or like flames. */
    rays(x, y, from, to, { n = 16, fill = BONE, wavy = false, wide = 0.42, short = 0.7, begin = 0, end = 1 } = {}) {
      for (let i = 0; i < n; i++) {
        const a = (begin + ((end - begin) * (i + (end - begin < 1 ? 0.5 : 0))) / n - 0.25) * TURN, far = i % 2 ? from + (to - from) * short : to, half = ((end - begin) * TURN * wide) / n;
        g.path((c) => {
          c.moveTo(x + Math.cos(a - half) * from, y + Math.sin(a - half) * from);
          if (wavy && !(i % 2)) {
            const mid = (from + far) / 2, bend = half * 1.3;
            c.quadraticCurveTo(x + Math.cos(a - half - bend) * mid, y + Math.sin(a - half - bend) * mid, x + Math.cos(a) * far, y + Math.sin(a) * far);
            c.quadraticCurveTo(x + Math.cos(a + half - bend) * mid, y + Math.sin(a + half - bend) * mid, x + Math.cos(a + half) * from, y + Math.sin(a + half) * from);
          } else {
            c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
            c.lineTo(x + Math.cos(a + half) * from, y + Math.sin(a + half) * from);
          }
          c.closePath();
        }, fill, null);
      }
      return g;
    },
    sun: (x, y, r, { fill = HOTTEST, rays = HOT, n = 24, to = r * 2.1, wavy = true } = {}) => g.rays(x, y, r * 1.08, to, { n, fill: rays, wavy }).disc(x, y, r, fill),
    moon: (x, y, r, fill = BONE, turn = 0) => g.at(x, y, () => g.path((c) => {
      c.arc(0, 0, r, 0.18 * TURN, 0.82 * TURN);
      c.arc(r * 0.5, 0, r * 0.88, 0.76 * TURN, 0.24 * TURN, true);
      c.closePath();
    }, fill), { turn }),
    eye(x, y, r, iris = color) {
      g.path((c) => {
        c.moveTo(x - r, y);
        c.quadraticCurveTo(x, y - r * 1.05, x + r, y);
        c.quadraticCurveTo(x, y + r * 1.05, x - r, y);
      }, BONE, INK, 2.5);
      return g.disc(x, y, r * 0.42, iris).disc(x, y, r * 0.2, INK).disc(x - r * 0.12, y - r * 0.14, r * 0.07, "#fff");
    },
    flame(x, y, size, { outer = HOT, inner = HOTTEST, turn = 0 } = {}) {
      const shape = "M0-50C6-30 26-20 26 6A26 26 0 0 1-26 6C-26-8-14-14-13-28-6-24-3-20-1-14 3-24 3-38 0-50Z";
      return g.at(x, y, () => {
        g.path(shape, outer, INK, 2 / size);
        c.save();
        c.translate(0, 9);
        c.scale(0.52, 0.52);
        g.path(shape, inner, null);
        c.restore();
      }, { size, turn });
    },
    drop: (x, y, size, fill = PALE, turn = 0) => g.at(x, y, () => g.path("M0-14C3-6 9-1 9 6A9 9 0 0 1-9 6C-9-1-3-6 0-14Z", fill, INK, 1.4), { size, turn }),
    bolt: (x, y, size, { fill = PALE, turn = 0 } = {}) => g.at(x, y, () => g.path("M8-60L-20 6H-3L-12 60 22-12H4L18-60Z", fill, INK, 2 / size), { size, turn }),
    /** From one place to another, and that is its point. */
    arrow(x, y, to, at, { fill = BONE, width = 4, head = 11, feathers = true } = {}) {
      const turn = Math.atan2(at - y, to - x) / TURN, long = Math.hypot(to - x, at - y);
      return g.at(x, y, () => {
        g.path((c) => c.rect(0, -width / 2, long - head, width), fill, INK, 1.5);
        g.path((c) => (c.moveTo(long, 0), c.lineTo(long - head * 1.7, -head * 0.75), c.lineTo(long - head * 1.2, 0), c.lineTo(long - head * 1.7, head * 0.75), c.closePath()), fill, INK, 1.5);
        if (feathers) for (const k of [0, 9, 18]) for (const side of [-1, 1]) g.path((c) => (c.moveTo(k + 8, 0), c.lineTo(k - 4, side * 9), c.lineTo(k - 12, side * 9), c.lineTo(k, 0)), RED, INK, 0.8);
      }, { turn });
    },
    wave(y, { high = 9, long = 40, fill = color, line = BONE, shift = 0, thick = 60 } = {}) {
      return g.path((c) => {
        c.moveTo(-long, y);
        for (let x = -long + shift; x < WIDE + long; x += long) {
          c.quadraticCurveTo(x + long * 0.3, y - high * 1.8, x + long * 0.62, y - high * 0.5);
          c.quadraticCurveTo(x + long * 0.72, y + high * 0.4, x + long, y);
        }
        c.lineTo(WIDE + long, y + thick);
        c.lineTo(-long, y + thick);
      }, fill, line, 1);
    },
    ground(y, fill = INK, line = BONE, bumps = 5) {
      return g.path((c) => {
        c.moveTo(-5, HIGH + 5);
        c.lineTo(-5, y);
        for (let i = 1; i <= bumps; i++) c.quadraticCurveTo((WIDE / bumps) * (i - 0.5), y - 6 - random() * 14, (WIDE / bumps) * i + 5, y + random() * 5);
        c.lineTo(WIDE + 5, HIGH + 5);
      }, fill, line, 1);
    },
    gear(x, y, r, { n = 10, fill = BONE, hole = 0.38, turn = 0 } = {}) {
      g.path((c) => {
        for (let i = 0; i < n * 4; i++) {
          const a = ((i + 0.5) / n / 4 + turn) * TURN, far = i % 4 < 2 ? r : r * 0.8;
          c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
        }
        c.closePath();
      }, fill);
      return hole ? g.disc(x, y, r * hole, INK) : g;
    },
    wing: (x, y, size, { fill = BONE, flip = false, turn = 0 } = {}) => g.at(x, y, () => {
      for (let i = 4; i >= 0; i--) g.path((c) => {
        const a = -0.62 + i * 0.24, long = 76 - i * 11;
        c.moveTo(0, i * 3);
        c.quadraticCurveTo(Math.cos(a - 0.25) * long * 0.7, Math.sin(a - 0.25) * long * 0.7, Math.cos(a) * long, Math.sin(a) * long);
        c.quadraticCurveTo(Math.cos(a + 0.22) * long * 0.7, Math.sin(a + 0.22) * long * 0.7 + 5, 0, i * 3 + 9);
      }, i % 2 ? "#c9b9a6" : fill, INK, 1.2);
    }, { size, flip, turn }),
    chain(x, y, to, at, { size = 6, fill = BONE } = {}) {
      const n = Math.max(2, Math.round(Math.hypot(to - x, at - y) / (size * 1.45))), turn = Math.atan2(at - y, to - x);
      for (let i = 0; i <= n; i++) g.at(x + ((to - x) * i) / n, y + ((at - y) * i) / n, () => {
        g.path((c) => c.ellipse(0, 0, size, i % 2 ? size * 0.22 : size * 0.6, 0, 0, TURN), null, INK, 5);
        g.path((c) => c.ellipse(0, 0, size, i % 2 ? size * 0.22 : size * 0.6, 0, 0, TURN), null, fill, 2.4);
      }, { turn: turn / TURN });
      return g;
    },
    skull: (x, y, size, fill = BONE) => g.at(x, y, () => {
      g.path("M-24-4C-26-30-12-40 0-40S26-30 24-4C24 6 18 8 16 12L15 26H-15L-16 12C-18 8-24 6-24-4Z", fill, INK, 2);
      g.path("M-17-8C-17-16-5-16-4-8S-15 4-17-8ZM17-8C17-16 5-16 4-8S15 4 17-8ZM0 2L-4 11H4Z", INK, null);
      g.path("M-9 16V26M-3 16V26M3 16V26M9 16V26", null, INK, 1.8);
    }, { size }),
    /** An open hand, palm to us, that points up. */
    hand: (x, y, size, { fill = BONE, turn = 0, flip = false } = {}) => g.at(x, y, () => {
      g.path("M-20 62L-22 20C-24 8-24-2-23-10L-24-34C-24-41-15-41-14-34L-12-14-12-48C-12-56-2-56-2-48L-1-16 2-53C3-61 13-60 12-52L10-15 17-42C19-49 28-47 26-39L21-4C27-10 33-16 38-18 45-20 48-13 43-8L25 18C21 28 19 36 20 62Z", fill, INK, 2.2);
      g.path("M-16 12C-6 6 4 8 14 16M-17 22C-8 16 0 20 6 32M-12-14L-11-4M-1-16L-1-5M10-15L9-3", null, INK, 1.4);
    }, { size, turn, flip }),
    /** One of the game's pictures, `w` wide, around its middle. `crop` is a part of it: x, y, width and height. With `rim`, a thin line of light goes around it. */
    print(name, x, y, w, { turn = 0, flip = false, light = 1.5, tint = null, crop = null, rim = BONE, plain = false } = {}) {
      const picture = pictures[name], [sx, sy, sw, sh] = crop ?? [0, 0, picture.width, picture.height], layer = sheet(), l = layer.getContext("2d");
      l.scale(SCALE, SCALE);
      l.setTransform(c.getTransform());
      l.translate(x, y);
      l.rotate(turn * TURN);
      l.scale(flip ? -1 : 1, 1);
      l.imageSmoothingQuality = "high";
      l.drawImage(picture, sx, sy, sw, sh, -w / 2, ((-w / 2) * sh) / sw, w, (w * sh) / sw);
      if (!plain) engrave(layer, { light, tint });
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      const around = (color, far) => {
        const edge = sheet(), e = edge.getContext("2d");
        for (let i = 0; i < 16; i++) e.drawImage(layer, Math.cos((i / 16) * TURN) * far, Math.sin((i / 16) * TURN) * far);
        e.globalCompositeOperation = "source-in";
        e.fillStyle = color;
        e.fillRect(0, 0, edge.width, edge.height);
        c.drawImage(edge, 0, 0);
      };
      if (rim) around(INK, 7), around(rim, 4), around(INK, 2);
      c.drawImage(layer, 0, 0);
      c.restore();
      return g;
    },
    /** The Ember from above with its roof on, bow up, `long` from end to end. */
    ship(x, y, long, { turn = 0, flames = 0, light = 1.9, rim = BONE } = {}) {
      return g.at(x, y, () => {
        const w = long / 20;
        if (flames) for (const side of [-1, 1]) {
          g.path((c) => (c.moveTo(side * w * 3.3 - w * 0.85, long * 0.47), c.quadraticCurveTo(side * w * 3.3 - w, long * 0.5 + flames * 0.4, side * w * 3.3, long * 0.48 + flames), c.quadraticCurveTo(side * w * 3.3 + w, long * 0.5 + flames * 0.4, side * w * 3.3 + w * 0.85, long * 0.47)), HOT, INK, 1.5);
          g.path((c) => (c.moveTo(side * w * 3.3 - w * 0.4, long * 0.47), c.lineTo(side * w * 3.3, long * 0.48 + flames * 0.6), c.lineTo(side * w * 3.3 + w * 0.4, long * 0.47)), HOTTEST, null);
        }
        g.print("ember-whole", 0, 0, long, { turn: -0.25, light, rim });
      }, { turn });
    },
    /** One of the crew, from the front. */
    stoker: (x, y, w, { who = 3, flip = false, light = 1.15, tint = null, turn = 0, rim = BONE } = {}) => g.print("crew", x, y, w, { crop: [who * 218, 0, 218, 251], flip, light, tint, turn, rim }),
    /** One of our guns, that points up unless it is turned. */
    gun: (name, x, y, long, { turn = 0, light = 1.8, rim = BONE } = {}) => g.print(name, x, y, long, { turn: turn - 0.25, light, rim }),
    /** Worn: ink that didn't take, more of it at the edges, and paper that has darkened. */
    finish() {
      c.setTransform(1, 0, 0, 1, 0, 0);
      const image = c.getImageData(0, 0, out.width, out.height), d = image.data;
      for (let i = 0; i < d.length; i += 4) {
        const n = (random() - 0.5) * 9;
        for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, d[i + k] + n));
      }
      c.putImageData(image, 0, 0);
      c.scale(SCALE, SCALE);
      for (let i = 0; i < 60; i++) {
        c.globalAlpha = 0.25 + random() * 0.35;
        c.fillStyle = INK;
        const x = random() * WIDE, y = random() * HIGH, r = 0.3 + random() ** 4 * 2;
        c.beginPath();
        c.ellipse(x, y, r * (1 + random() * 2), r, random() * 6, 0, TURN);
        c.fill();
      }
      c.globalAlpha = 1;
      const edge = c.createRadialGradient(120, 160, 110, 120, 160, 215);
      edge.addColorStop(0, "#08050600");
      edge.addColorStop(1, "#080506b0");
      c.fillStyle = edge;
      c.fillRect(0, 0, WIDE, HIGH);
      return out;
    },
  };
  return g;
}
