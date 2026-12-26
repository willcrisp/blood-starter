// The saw ring around the ship: a chain with hooked teeth on arms that hold it. It lies close and dark until the ship spins, and then the arms push it out, it runs, and its teeth get hot. When it cuts is in `live/relics.blood`.

import { glows } from "./fire.js";
import { el } from "./kit.js";
import { isStill, load, shrink } from "./paint.js";
import { DEEP, halfOf } from "./ship.js";

/** The pictures, all made in one measure (`art/npcs/pieces.js`): so many pixels for 1 there, and the pixel to put in place. */
const art = (src, px, x, y) => ({ picture: load(src), px, x, y, sizes: [] });
const LINK = art("sawlink.webp", 65.8, 72, 39), RED = art("sawlinkred.webp", 65.8, 72, 39), TOOTH = art("sawtooth.webp", 100, 90, 175), HOT = art("sawtoothhot.webp", 112.4, 76.4, 196.4), ARM = art("sawarm.webp", 37.5, 34.5, 37);
/** How far from the hull the chain runs, how much nearer it lies at rest, how round its corners are, and how fast it goes, all in units. */
const OUT = 4.8, TUCKED = 2, ROUND = 9, FAST = 52;
/** A link is about this long, and each so-manieth is red. */
const LONG = 4.4, REDS = 6;
/** Where along the ship an arm holds it, on both sides, and how large 1 of its picture is. The first part of it stays on the hull, and the rest slides. */
const ARMS = [-20, 20, 64, 90], ARM_SIZE = 1.55, FIXED = 2.3;

/** All around the ship, `[x, y, way ahead]` for each half unit, clockwise. */
const PATH = (() => {
  const half = (x) => halfOf(x) + OUT, top = [[-33 - OUT, -half(-33)], [12 + OUT, -half(0)], [12 + OUT, -half(12)], [80, -half(80)], [103 + OUT, -half(103)]], corners = [...top, ...top.toReversed().map(([x, y]) => [x, -y])];
  const all = [], curve = [];
  corners.forEach(([x, y], i) => {
    const before = corners.at(i - 1), after = corners[(i + 1) % corners.length], to = ([tx, ty]) => {
      const far = Math.hypot(tx - x, ty - y), part = Math.min(ROUND, far / 2) / far;
      return [x + (tx - x) * part, y + (ty - y) * part];
    }, [ax, ay] = to(before), [bx, by] = to(after);
    for (let k = 0; k <= 12; k++) {
      const t = k / 12, u = 1 - t;
      curve.push([u * u * ax + 2 * u * t * x + t * t * bx, u * u * ay + 2 * u * t * y + t * t * by]);
    }
  });
  let left = 0;
  curve.forEach(([x, y], i) => {
    const [toX, toY] = curve[(i + 1) % curve.length], long = Math.hypot(toX - x, toY - y);
    for (; left < long; left += 0.5) all.push([x + ((toX - x) * left) / long, DEEP / 2 + y + ((toY - y) * left) / long, Math.atan2(toY - y, toX - x)]);
    left -= long;
  });
  return all;
})();
const LINKS = Math.round(PATH.length / 2 / LONG / REDS) * REDS, STEP = PATH.length / LINKS, SIZE = STEP / 4;

/** The place so many links along the chain, pulled in by `tuck`. */
function along(links, tuck) {
  const at = ((links * STEP) % PATH.length + PATH.length) % PATH.length, i = Math.floor(at), part = at - i, [x, y, way] = PATH[i], [toX, toY] = PATH[(i + 1) % PATH.length];
  const far = Math.hypot(toX - x, toY - y) > 1 ? 0 : part;
  return [x + (toX - x) * far - Math.sin(way) * tuck, y + (toY - y) * far + Math.cos(way) * tuck];
}

export function saws(view) {
  const { c } = view;
  let out = 0, gone = 0, heat = 0, hot = null;
  /** The hot edge has only its shape from the picture: dull red at the foot, nearly white at the tip. */
  HOT.picture.decode().then(() => {
    const { naturalWidth: wide, naturalHeight: high } = HOT.picture, canvas = el("canvas", { width: wide, height: high }), brush = canvas.getContext("2d"), warm = brush.createLinearGradient(0, high, wide * 0.75, 0);
    for (const [at, color] of [[0, "#ff4a2600"], [0.35, "#ff4a26b0"], [0.75, "#ff8a3a"], [1, "#ffe2b8"]]) warm.addColorStop(at, color);
    brush.drawImage(HOT.picture, 0, 0);
    brush.globalCompositeOperation = "source-in";
    brush.fillStyle = warm;
    brush.fillRect(0, 0, wide, high);
    hot = canvas;
  }, () => {});

  /** The picture, not much larger than it will be on the screen, or its edges would crawl. */
  function small(one, size) {
    const want = Math.min(1, (size / one.px) * view.scale * devicePixelRatio * 1.3), step = Math.max(0, Math.floor(-Math.log2(want)));
    return (one.sizes[step] ??= step ? shrink(one.picture, 0.5 ** step) : one.picture);
  }
  /** Draws it at 0, with 1 of its own as large as `size`. */
  function put(one, size, picture = small(one, size)) {
    const k = size / one.px;
    c.drawImage(picture, -one.x * k, -one.y * k, one.picture.naturalWidth * k, one.picture.naturalHeight * k);
  }

  function drawArms(tuck) {
    const k = ARM_SIZE / ARM.px, cut = ARM.x + FIXED * ARM.px, { naturalWidth: wide, naturalHeight: high } = ARM.picture;
    for (const x of ARMS) for (const side of [-1, 1]) {
      const slope = x > 80 ? 10 / (23 + OUT) : 0, lean = Math.atan(slope);
      c.save();
      c.translate(x, DEEP / 2 + side * (halfOf(Math.min(x, 80)) + OUT - slope * (x - 80)));
      c.rotate(side * (Math.PI / 2 - lean));
      c.translate(-4 * ARM_SIZE, 0);
      c.drawImage(ARM.picture, cut, 0, wide - cut, high, (cut - ARM.x) * k - tuck, -ARM.y * k, (wide - cut) * k, high * k);
      c.drawImage(ARM.picture, 0, 0, cut, high, -ARM.x * k, -ARM.y * k, cut * k, high * k);
      c.restore();
    }
  }

  /** Sparks where it bites, thrown the way it runs. */
  function drawSparks(swarm, now) {
    c.save();
    c.globalCompositeOperation = "lighter";
    c.lineCap = "round";
    for (const one of swarm) {
      let near = 9, at = null;
      for (let i = 0; i < PATH.length; i += 4) {
        const far = Math.hypot(PATH[i][0] - one.x, PATH[i][1] - one.y);
        if (far < near) [near, at] = [far, PATH[i]];
      }
      if (!at) continue;
      const [x, y, way] = at, [px, py] = [x + Math.sin(way) * 3, y - Math.cos(way) * 3];
      c.globalAlpha = 0.8 * out;
      c.drawImage(glows.yellow, px - 5, py - 5, 10, 10);
      for (let i = 0; i < 7; i++) {
        const age = isStill() ? 0.4 : (now / 260 + i / 7 + (one.id % 13) / 13) % 1, turn = way - 0.15 - 0.75 * (((i * 37 + (one.id % 11) * 17) % 23) / 23), far = 2 + 15 * age, long = 3.4 * (1 - age);
        c.globalAlpha = (1 - age) * out;
        c.strokeStyle = i % 3 ? "#ff8a3a" : "#ffe2b8";
        c.lineWidth = Math.max(0.35, 1.1 / view.scale);
        c.beginPath();
        c.moveTo(px + Math.cos(turn) * far, py + Math.sin(turn) * far);
        c.lineTo(px + Math.cos(turn) * (far + long), py + Math.sin(turn) * (far + long));
        c.stroke();
      }
    }
    c.restore();
  }

  /** Call it for every frame in which the ship has the ring. */
  return function draw({ isSawing, swarm }, now, seconds) {
    out += ((isSawing ? 1 : 0) - out) * (1 - Math.exp(-seconds * 8));
    // Steel takes longer to get hot, and to cool.
    heat += ((isSawing ? 1 : 0) - heat) * (1 - Math.exp(-seconds * (isSawing ? 2.5 : 1.4)));
    if (!isStill()) gone = (gone + (seconds * FAST * out) / (STEP / 2)) % REDS;
    if (!hot || [LINK, RED, TOOTH, ARM].some(({ picture }) => !picture.naturalWidth)) return;
    const tuck = TUCKED * (1 - out);
    c.save();
    c.imageSmoothingQuality = "high";
    drawArms(tuck);
    const places = Array.from({ length: LINKS }, (_, i) => {
      const [x, y] = along(i + gone - 0.25, tuck), [toX, toY] = along(i + gone + 0.25, tuck);
      return [(x + toX) / 2, (y + toY) / 2, Math.atan2(toY - y, toX - x)];
    });
    const each = (draw) => places.forEach(([x, y, way], i) => {
      c.save();
      c.translate(x, y);
      c.rotate(way);
      draw(i);
      c.restore();
    });
    each(() => {
      c.scale(1, 0.4 + 0.6 * out);
      put(TOOTH, SIZE);
    });
    if (heat > 0.02) {
      c.globalCompositeOperation = "lighter";
      each(() => {
        c.scale(1, 0.4 + 0.6 * out);
        c.globalAlpha = heat * 0.4;
        c.drawImage(glows.ember, SIZE * 0.35 - 3.2, -SIZE * 1.1 - 3.2, 6.4, 6.4);
        c.globalAlpha = heat;
        put(HOT, SIZE, hot);
      });
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
    }
    each((i) => put(i % REDS ? LINK : RED, SIZE));
    c.restore();
    if (out > 0.3) drawSparks(swarm, now);
  };
}
