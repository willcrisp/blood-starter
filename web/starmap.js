// The star map, for whoever stands at it. Nobody knows what is out there: the warmth of a place can be felt from afar, but only roughly, and what it is shows once the ship's radar reaches it.
// What the radar has seen follows from `trail` and `isKnown` in `live/mission.blood`, so everyone's map is the same, also of those who come later.

import { drawBlastMap, gapTo } from "./blast.js";

/** `RADAR` in live/mission.blood, and from where to where the map goes, in units of space. */
const RADAR = 480, MAP = { left: -360, right: 5340, top: -960, bottom: 960 };
const PALE = "191 233 255", GATE_SOCKETS = [0, 1, 2].map((k) => -Math.PI / 2 + (k * Math.PI * 2) / 3), NOWHERE = 255;
/** How much slower the brakes make the ship in a second, without anything built in: `THRUST` in live/space.blood. */
const THRUST = 7;
/** How places are called, and their color. */
const NAMES = { wreck: ["WRECK", "#ff6a2c"], station: ["STATION", "#ff6a2c"], raider: ["NPC RAIDER", "#ff6a2c"], rocks: ["ROCKS", "#ff6a2c"], yard: ["YARD", "#7fc0ff"], barge: ["BARGE", "#ffc46a"], gate: ["GATE", "#eadccb"], salvage: ["SALVAGE", "#d8d0c2"] };
/** Where a tougher guard is, which one can also feel from afar: larger and hotter than the others. */
const HARD = "#ff4258", HOTTER = 1.6;
/** How far from the truth a warmth seems to be at most, in units of space, and how much of that is left for each unit until the radar has it. */
const VAGUE = 130, CLEARING = 0.35;
/** So many milliseconds the radar takes to go round, and the ring around something new to fade. */
const ROUND = 7000, NEWS = 2600;

function diceOf(seed) {
  let n = (Math.abs(Math.round(seed)) % 2147483646) + 1;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}

/** The stones of the asteroid belt around the quiet rocks, from its middle, in units of space: a long, bent band, that is thicker in the middle. They are the same on the map and outside of the ship. `kind` is one of three pictures. */
export const BELT = (() => {
  const dice = diceOf(41), stones = [];
  for (let i = 0; i < 190; i++) {
    const along = (dice() + dice() - 1) * 430, aside = (dice() + dice() + dice() - 1.5) * (75 - Math.abs(along) * 0.09), size = 3 + dice() ** 4 * 20, turn = dice() * 7, kind = Math.floor(dice() * 3);
    const [x, y] = [aside + (along * along) / 1100 - 30, along];
    // The middle has a picture of its own, and room to stop.
    if (Math.hypot(x, y) > 62 + size) stones.push({ x, y, size, turn, kind });
  }
  return stones;
})();

/** Soft noise from 0 to 1, as large as it is asked for and always the same for the same dice. */
function noise(dice, wide, deep, first) {
  const out = new Float32Array(wide * deep);
  for (let cell = first, much = 0.5; cell >= 2; cell /= 2, much /= 2) {
    const across = Math.ceil(wide / cell) + 2, grid = Float32Array.from({ length: across * (Math.ceil(deep / cell) + 2) }, dice), ease = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < deep; y++) for (let x = 0; x < wide; x++) {
      const gx = Math.floor(x / cell), gy = Math.floor(y / cell), tx = ease(x / cell - gx), ty = ease(y / cell - gy), i = gy * across + gx;
      out[y * wide + x] += much * ((grid[i] * (1 - tx) + grid[i + 1] * tx) * (1 - ty) + (grid[i + across] * (1 - tx) + grid[i + across + 1] * tx) * ty);
    }
  }
  return out;
}

const sheet = (wide, deep) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(wide)), height: Math.max(1, Math.round(deep)) });

/** What the map needs from the ship's screen: the canvas `c`, the `pictures` of the places, and how things are drawn there. */
export function starMap(c, { pictures, drawPanel, say, degrees, three }) {
  let made = "", dark, deep, mask, ground, seenFor = "", spot, wasAwaited = false, picked = 0;
  /** When the map first showed each place, for the ring around what is new. */
  const news = new Map(), small = new Map();

  /** Paints space twice, as it is and as it looks to who knows nothing about it, and the soft spot that uncovers it. `one` is how many pixels a unit has. */
  function paint(space, wide, high, one, middle) {
    const gate = space.places.at(-1), dice = diceOf(gate.x * 7 + gate.y * 13), part = Math.max(3, wide / 620), [w, h] = [Math.ceil(wide / part), Math.ceil(high / part)];
    const murk = noise(dice, w, h, w / 7), dust = noise(dice, w, h, w / 9), veil = noise(dice, w, h, w / 6), rust = noise(dice, w, h, w / 5), lean = (dice() - 0.5) * 0.7, pixels = wide / 900;
    const cloud = (colorOf) => {
      const canvas = sheet(w, h), to = canvas.getContext("2d"), data = to.createImageData(w, h);
      for (let i = 0; i < w * h; i++) data.data.set(colorOf(i, i % w, Math.floor(i / w)), i * 4);
      to.putImageData(data, 0, 0);
      return canvas;
    };
    /** How deep in the band of dust that goes across the whole map a place is, from 0 to 1 */
    const band = (x, y) => Math.exp(-(((y - 0.5 - (x - 0.5) * lean) / 0.3) ** 2));
    const start = (clouds) => {
      const canvas = sheet(wide, high), to = canvas.getContext("2d");
      to.imageSmoothingQuality = "high";
      to.drawImage(clouds, 0, 0, wide, high);
      return [canvas, to];
    };
    const stars = (to, count, bright) => {
      for (let i = 0; i < count; i++) {
        const [x, y] = [dice(), dice()], size = (0.3 + dice() ** 12 * 1.5) * Math.max(1, pixels), light = (0.2 + dice() * 0.8) * bright;
        // Most of them are in the band.
        if (dice() > 0.3 + band(x, y) * 0.7) continue;
        to.fillStyle = dice() < 0.2 ? `rgb(255 217 160 / ${light})` : `rgb(214 230 245 / ${light})`;
        to.beginPath();
        to.arc(x * wide, y * high, size, 0, 7);
        to.fill();
      }
    };
    let to;
    [dark, to] = start(cloud((i) => { const m = Math.max(0, murk[i] - 0.28); return [9 + m * 46, 11 + m * 54, 15 + m * 68, 255]; }));
    stars(to, 260, 0.22);
    [deep, to] = start(cloud((i, x, y) => {
      // Thin threads run through it, where the noise is just in the middle.
      const b = band(x / w, y / h), thread = Math.max(0, 1 - Math.abs(veil[i] - 0.48) * 9) ** 2, d = Math.max(0, dust[i] - 0.3) * b * (0.75 + thread * 1.5), r = Math.max(0, rust[i] - 0.46) * b * (0.5 + thread);
      return [5 + d * 76 + r * 145, 8 + d * 118 + r * 70, 14 + d * 158 + r * 42, 255];
    }));
    stars(to, 2600, 0.95);
    for (const place of space.places) scatter(to, place, one, [(place.x - MAP.left) * one, middle + place.y * one]);
    const reach = Math.ceil(RADAR * one);
    [mask, ground] = [sheet(wide, high), sheet(wide, high)];
    spot = sheet(reach * 2, reach * 2);
    const s = spot.getContext("2d"), soft = s.createRadialGradient(reach, reach, reach * 0.8, reach, reach, reach);
    for (let k = 0; k <= 8; k++) soft.addColorStop(k / 8, `rgb(0 0 0 / ${0.5 + 0.5 * Math.cos((k / 8) * Math.PI)})`);
    s.fillStyle = soft;
    s.fillRect(0, 0, reach * 2, reach * 2);
    seenFor = "";
    small.clear();
  }

  /** What lies around a place: the belt around the rocks, and what broke off a wreck. The radar uncovers it bit by bit. */
  function scatter(to, { x, y, kind }, one, at) {
    const dice = diceOf(x * 3 + y), stone = (px, py, size, turn) => {
      const corners = 5 + Math.floor(dice() * 3), light = 0.75 + dice() * 0.4;
      to.fillStyle = `rgb(${112 * light} ${106 * light} ${100 * light})`;
      to.beginPath();
      for (let k = 0; k < corners; k++) {
        const way = turn + (k / corners) * Math.PI * 2, far = size * (0.7 + dice() * 0.45);
        to.lineTo(at[0] + px * one + Math.cos(way) * far, at[1] + py * one + Math.sin(way) * far);
      }
      to.fill();
    };
    if (kind === "rocks") for (const each of BELT) stone(each.x, each.y, Math.max(0.8, each.size * one * 0.75), each.turn);
    if (kind !== "wreck") return;
    const way = dice() * 7;
    for (let i = 0; i < 46; i++) {
      const far = 40 + dice() ** 1.6 * 300, aside = way + (dice() - 0.5) * 0.7;
      stone(Math.cos(aside) * far, Math.sin(aside) * far, Math.max(0.6, (1.5 + dice() * 5) * one), dice() * 7);
    }
  }

  /** The picture of a place, about `size` pixels large. Our steel is dark, so on the map it gets more light. */
  function pictureOf(kind, size) {
    const picture = pictures[kind], key = kind + Math.round(size);
    if (!picture.naturalWidth) return null;
    if (!small.has(key)) {
      const part = size / Math.max(picture.naturalWidth, picture.naturalHeight), canvas = sheet(picture.naturalWidth * part, picture.naturalHeight * part), to = canvas.getContext("2d");
      to.imageSmoothingQuality = "high";
      to.drawImage(picture, 0, 0, canvas.width, canvas.height);
      to.globalCompositeOperation = "lighter";
      to.globalAlpha = 0.8;
      to.drawImage(canvas, 0, 0);
      small.set(key, canvas);
    }
    return small.get(key);
  }

  const ring = (x, y, reach, wide, color) => {
    c.lineWidth = wide;
    c.strokeStyle = color;
    c.beginPath();
    c.arc(x, y, reach, 0, 7);
    c.stroke();
  };
  const glow = (x, y, reach, from, to) => {
    const light = c.createRadialGradient(x, y, 0, x, y, reach);
    [from, to, to.replace(/[\d.]+\)$/, "0)")].forEach((color, i) => light.addColorStop([0, 0.3, 1][i], color));
    c.fillStyle = light;
    c.fillRect(x - reach, y - reach, reach * 2, reach * 2);
  };

  return {
    /** The keys go to the next place. */
    turn: (by) => (picked += by),
    /** Call it for every frame, with where `foe` is in space, where a finger or the mouse is (`at`), the size of the page, and how much of its width a button at the side needs. */
    draw(ship, foe, space, cores, at, now, { width, height, beside }) {
      const ratio = devicePixelRatio, isStill = matchMedia("(prefers-reduced-motion: reduce)").matches, across = MAP.right - MAP.left, foot = 58;
      // On a large screen, it stays below what is in the corners.
      const most = height - foot - (height < 600 ? 90 : 224);
      const one = Math.min((width - 24) / across, most / (MAP.bottom - MAP.top)), wide = across * one, high = Math.min(most, Math.max((MAP.bottom - MAP.top) * one, wide * 0.52)), all = high + foot;
      const x0 = Math.min((width - wide) / 2, Math.max(12, width - wide - beside)), y0 = (height - all) / 2, middle = high / 2, on = ({ x, y }) => [x0 + (x - MAP.left) * one, y0 + middle + y * one];
      const gate = space.places.at(-1), size = [wide, high, ratio, gate.x, gate.y].join();
      if (made !== size) paint(space, wide * ratio, high * ratio, one * ratio, middle * ratio);
      made = size;

      // A warmth seems to be somewhere near where it is, and the nearer we are the better one knows.
      const hint = (place) => {
        const far = Math.hypot(place.x - ship.x, place.y - ship.y), off = Math.min(VAGUE, Math.max(0, far - RADAR) * CLEARING), way = diceOf(place.x + place.y * 3)() * 7;
        return { x: place.x + Math.cos(way) * off, y: place.y + Math.sin(way) * off, blur: off / VAGUE };
      };
      // What has nothing left is only a shadow of itself, and nobody has to find it. What the blast has reached is gone.
      const salvage = space.nests.filter((one) => one.isKnown && !one.isCleared).map((one) => ({ ...one, kind: "salvage" }));
      const places = [...space.places, ...salvage].filter((place) => (!place.isDone || place.kind === "yard") && (gapTo(space, place) > 0 || place === gate)).sort((a, b) => a.x - b.x).map((place) => {
        const [name, color] = place.isKnown ? NAMES[place.kind] : ["SIGNAL", "#d9774f"];
        return { ...place, ...(place.isKnown ? {} : hint(place)), name, color: place.isHard ? HARD : color };
      });
      // With all the cores on board, there is one way left, so it is the first to be shown.
      if (cores >= 3 && !wasAwaited) picked = places.findIndex((place) => place.kind === "gate");
      wasAwaited = cores >= 3;
      if (at) {
        const far = places.map((place) => Math.hypot(on(place)[0] - at[0], on(place)[1] - at[1]));
        picked = far.indexOf(Math.min(...far));
      }
      const to = places[((picked % places.length) + places.length) % places.length], [tx, ty] = on(to), [sx, sy] = on(ship), reach = RADAR * one, large = Math.min(64, Math.max(30, one * 230)), vague = ({ blur, isHard }) => (20 + blur * 16) * (isHard ? HOTTER : 1) * Math.min(1, Math.max(0.55, one * 4));

      drawPanel(x0 - 4, y0 - 4, wide + 8, all + 8);
      c.save();
      c.beginPath();
      for (const [px, py] of [[10, 0], [wide - 10, 0], [wide, 10], [wide, high], [0, high], [0, 10]]) c.lineTo(x0 + px, y0 + py);
      c.clip();
      // Space, and what the radar has seen of it
      const wanted = [Math.round(sx * 2), Math.round(sy * 2), space.trail.length].join();
      if (seenFor !== wanted) {
        const m = mask.getContext("2d"), g = ground.getContext("2d");
        m.globalCompositeOperation = "source-over";
        m.clearRect(0, 0, mask.width, mask.height);
        for (const mark of [...space.trail, ship]) m.drawImage(spot, (on(mark)[0] - x0) * ratio - spot.width / 2, (on(mark)[1] - y0) * ratio - spot.height / 2);
        m.globalCompositeOperation = "source-in";
        m.drawImage(deep, 0, 0);
        g.drawImage(dark, 0, 0);
        g.drawImage(mask, 0, 0);
        seenFor = wanted;
      }
      c.drawImage(ground, x0, y0, wide, high);

      // The way we came
      c.setLineDash([1, 5]);
      c.lineWidth = 1.2;
      c.strokeStyle = `rgb(${PALE} / 0.4)`;
      c.beginPath();
      space.trail.forEach((mark, i) => {
        const last = space.trail[i - 1];
        if (last && Math.hypot(mark.x - last.x, mark.y - last.y) < 300) c.lineTo(...on(mark));
        else c.moveTo(...on(mark));
      });
      c.stroke();
      c.setLineDash([]);
      const [bx, by] = on(space.star);
      drawBlastMap(c, { x: bx, y: by, reach: space.blast * one }, [x0, y0, x0 + wide, y0 + high], isStill ? 0 : now);

      // The radar: a thin circle with a mark for every 30 degrees, and a light that goes round
      if (!isStill && c.createConicGradient) {
        const way = ((now % ROUND) / ROUND) * Math.PI * 2, sweep = c.createConicGradient(way, sx, sy);
        sweep.addColorStop(0, `rgb(${PALE} / 0)`);
        sweep.addColorStop(0.8, `rgb(${PALE} / 0)`);
        sweep.addColorStop(1, `rgb(${PALE} / 0.13)`);
        c.fillStyle = sweep;
        c.beginPath();
        c.arc(sx, sy, reach, 0, 7);
        c.fill();
      }
      ring(sx, sy, reach, 1, `rgb(${PALE} / 0.55)`);
      c.beginPath();
      for (let k = 0; k < 12; k++) {
        const [cos, sin] = [Math.cos((k * Math.PI) / 6), Math.sin((k * Math.PI) / 6)], long = k % 3 ? 3 : 7;
        c.moveTo(sx + cos * reach, sy + sin * reach);
        c.lineTo(sx + cos * (reach - long), sy + sin * (reach - long));
      }
      c.stroke();
      // Where we fly
      const [cos, sin] = [Math.cos(space.heading), Math.sin(space.heading)];
      c.strokeStyle = `rgb(${PALE} / 0.3)`;
      c.setLineDash([2, 6]);
      c.beginPath();
      c.moveTo(sx + cos * 20, sy + sin * 20);
      c.lineTo(sx + cos * wide, sy + sin * wide);
      c.stroke();
      c.setLineDash([]);
      // Where it would come to rest if whoever steers braked now. The navigator says when.
      const pace = Math.hypot(ship.vx, ship.vy), rest = (pace * pace) / (2 * (THRUST + 2 * space.fit.brakes)) * one;
      if (rest > 6) {
        const [ux, uy] = [ship.vx / pace, ship.vy / pace], [ex, ey] = [sx + ux * rest, sy + uy * rest];
        c.strokeStyle = `rgb(${PALE} / 0.95)`;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(ex, ey);
        c.moveTo(ex - uy * 7, ey + ux * 7);
        c.lineTo(ex + uy * 7, ey - ux * 7);
        c.stroke();
      }

      for (const [i, place] of space.places.entries()) {
        const isNew = !news.has(i);
        // Whoever opens the map for the first time isn't told that all of it is new.
        if (place.isKnown && isNew) news.set(i, news.size ? now : -Infinity);
        const age = now - (news.get(i) ?? now), [x, y] = on(place), isBurnt = gapTo(space, place) <= 0;
        if (!place.isKnown || place.kind === "gate" || isBurnt) continue;
        const picture = pictureOf(place.kind, large * ratio);
        c.globalAlpha = Math.min(1, age / 500) * (place.isDone ? 0.4 : 1);
        if (picture) c.drawImage(picture, x - picture.width / ratio / 2, y - picture.height / ratio / 2, picture.width / ratio, picture.height / ratio);
        c.globalAlpha = 1;
        if (age < NEWS) ring(x, y, large * (0.4 + (age / NEWS) * 0.9), 1.5, `rgb(${PALE} / ${0.8 * (1 - age / NEWS)})`);
      }

      // The way to the one that is picked
      const away = Math.hypot(tx - sx, ty - sy), edge = to.kind === "salvage" ? large * 0.4 : to.kind === "gate" || to.isKnown ? large * 0.62 : vague(to);
      if (away > edge + 20) {
        c.globalAlpha = 0.75;
        c.lineWidth = 1.5;
        c.strokeStyle = to.color;
        c.beginPath();
        c.moveTo(sx + ((tx - sx) / away) * 20, sy + ((ty - sy) / away) * 20);
        c.lineTo(tx - ((tx - sx) / away) * edge, ty - ((ty - sy) / away) * edge);
        c.stroke();
        c.globalAlpha = 1;
      }
      for (const place of places) {
        const [x, y] = on(place), isPicked = place === to;
        if (place.kind === "gate") drawGate(x, y, large, cores, now);
        else if (!place.isKnown) {
          // Something warm, and nobody knows what
          const far = vague(place);
          for (let k = 0; k < 3; k++) {
            const way = now / (5200 + k * 1700) + place.x + k * 2.1, off = far * 0.3;
            glow(x + Math.cos(way) * off, y + Math.sin(way * 1.3) * off, far * (0.95 + 0.12 * Math.sin(now / 1300 + k * 2 + place.x)), ...(place.isHard ? ["rgb(255 200 150 / 0.42)", "rgb(255 66 60 / 0.2)"] : ["rgb(255 130 70 / 0.2)", "rgb(217 74 36 / 0.13)"]));
          }
          if (isPicked) {
            c.setLineDash([3, 5]);
            ring(x, y, far, 1.2, place.color);
            c.setLineDash([]);
          }
        } else if (place.kind === "salvage") {
          // Less of the same warmth, and the small ones around it
          glow(x, y, large * 0.15, "rgb(255 226 184 / 0.9)", "rgb(255 106 44 / 0.45)");
          c.fillStyle = "#a2a2a2";
          for (let k = 0; k < 6; k++) {
            const way = k * 1.05 + place.x + (isStill ? 0 : now / 9000), far = large * (0.2 + (k % 3) * 0.045);
            c.fillRect(x + Math.cos(way) * far - 0.75, y + Math.sin(way) * far - 0.75, 1.5, 1.5);
          }
          if (isPicked) ring(x, y, large * 0.4, 1.2, place.color);
        } else {
          // The one warm light that says there is something to get
          if (place.kind === "barge") glow(x, y, large * 0.2, "rgb(255 236 200 / 0.9)", "rgb(255 196 106 / 0.45)");
          else if (place.kind !== "yard") glow(x, y, large * (place.isHard ? 0.34 : 0.24), "rgb(255 226 184 / 1)", place.isHard ? "rgb(255 66 60 / 0.65)" : "rgb(255 106 44 / 0.6)");
          else glow(x, y, large * 0.24, "rgb(191 233 255 / 0.9)", "rgb(127 192 255 / 0.4)");
          if (isPicked) ring(x, y, large * 0.62, 1.2, place.color);
        }
        if (place.isKnown) label(place.name, x, y + large * (place.kind === "salvage" ? 0.4 : 0.62) + 11, isPicked);
      }
      // Whoever comes after us is where they are.
      if (space.guard < NOWHERE && space.foeHull > 0) {
        const [x, y] = on(foe);
        glow(x, y, 13, "rgb(255 66 88 / 0.7)", "rgb(255 66 88 / 0.3)");
        c.fillStyle = "#ff4258";
        c.beginPath();
        c.arc(x, y, 3.5 + Math.sin(now / 150), 0, 7);
        c.fill();
      }
      c.translate(sx, sy);
      c.rotate(space.heading);
      c.fillStyle = "#eadccb";
      c.strokeStyle = "#0b0c0f";
      c.lineWidth = 2;
      c.beginPath();
      for (const [px, py] of [[14, 0], [-7, -5], [-10, -7], [-8, 0], [-10, 7], [-7, 5]]) c.lineTo(px, py);
      c.closePath();
      c.stroke();
      c.fill();
      c.restore();

      c.fillStyle = "#4a4e57";
      c.fillRect(x0, y0 + high, wide, 1);
      const y = y0 + high + foot / 2 + 1;
      say(`BOW ${three(degrees(space.heading))}`, x0 + wide * 0.3, y, Math.min(24, wide / 18), "#a2a2a2");
      say(`${to.name.replace("NPC ", "")} ${three(degrees(Math.atan2(to.y - ship.y, to.x - ship.x)))}`, x0 + wide * 0.7, y, Math.min(30, wide / 14), to.color);
    },
  };

  /** A name on the map, with some dark around it, so that no star is in the way. */
  function label(text, x, y, isPicked) {
    c.font = "13px Anton, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = 4;
    c.strokeStyle = "#07090dcc";
    c.strokeText(text, x, y);
    say(text, x, y, 13, isPicked ? "#f2f2f2" : "#a2a2a2");
  }

  /** The Gate, which everyone knows about, with its sockets, and for how many of them there is a core on board. With all of them, it calls. */
  function drawGate(x, y, large, cores, now) {
    const reach = large * 0.36, isAwake = cores >= 3;
    if (isAwake) glow(x, y, large * 0.95, "rgb(255 138 60 / 0.35)", "rgb(255 106 44 / 0.2)");
    ring(x, y, reach, 5, "#0b0c0f");
    ring(x, y, reach, 2.5, "#eadccb");
    GATE_SOCKETS.forEach((way, k) => {
      const [px, py] = [x + Math.cos(way) * reach, y + Math.sin(way) * reach];
      c.fillStyle = k < cores ? "#ff6a2c" : "#0b0c0f";
      c.lineWidth = 1.5;
      c.strokeStyle = "#eadccb";
      c.beginPath();
      c.arc(px, py, 4, 0, 7);
      c.fill();
      c.stroke();
    });
    if (isAwake) ring(x, y, large * 0.58, 1.5, `rgb(255 138 60 / ${0.6 + 0.4 * Math.sin(now / 500)})`);
  }
}
