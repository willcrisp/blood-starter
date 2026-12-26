// What a pilot has learned, as one sees it: the jets that throw the ship aside, the wormhole that opens around it, the bow that crushes what it meets, and the small signs at the wheel that say what is ready. The rules are in `live/helm.blood`.

import { isStill } from "./paint.js";
import { DEEP, WIDE } from "./ship.js";

/** What `pick` says for each, how many columns and rows of the map a push can name, how many parts each of those has, and how far from the middle of space that goes: `STEP_LEFT`, `STEP_RIGHT`, `BRAKE_ON`, `BRAKE_OFF`, `JUMP`, `MOST`, `FINER` and `JUMP_FAR` in Blood. */
const STEP_LEFT = 126, STEP_RIGHT = 127, BRAKE_ON = 155, BRAKE_OFF = 156, JUMP = 130, MOST = 30, FINER = 5, FAR = 4500;
/** And `JUMP_INSIDE`: how near to the storm it can end. */
const INSIDE = 90;
/** The talents with which the ship slips through what flies at it, has two sidesteps, and burns with its jets, and those for the wormhole and its undertow, as bits, as in Blood. */
const SLIPS_BY = 8, TWICE = 16, BACKBLAST = 128, CAN_JUMP = 8, DRAGS_ALONG = 128, WHIP_ROUND = 64;
/** The jets: where they are on the upper side, and how long their flames are, without and with `BACKBLAST`. */
const JETS = [[-10, -9], [22, -3], [54, -3], [84, -1.2]], SHORT = 24, LONG = 66;
/** How far the wormhole opens, in units, and how long it takes to close behind us and the light to fade, in milliseconds. */
const WIDEST = 104, CLOSES = 750, LIGHT = 420;
const PALE = "191 233 255";

/** Its numbers, in the order of `put_helm` in Blood. `step` goes from 1 to 0 while the ship is thrown aside, and `opens` from 0 to 1 while the wormhole does. `next` and `night` are how far each is ready, up to 1. `again` is how much is left of the way back, from 1 to 0, and `back` where that goes. `whip` is how far the ship is from whipping around again. `isAuto` is whether the autobrake is on, and `isStopping` whether it works now. */
export const readHelm = (next) => ({ helm: { thrusters: next(), wormhole: next(), engines: next(), steps: next(), next: next(), step: next(), isLeft: next() === 1, night: next(), opens: next(), isRamming: next() === 1, canDash: next() === 1, again: next(), back: { x: next(), y: next() }, whip: next(), isWhipping: next() === 1, isAuto: next() === 1, isStopping: next() === 1 } });

export const pickOfStep = (isLeft) => (isLeft ? STEP_LEFT : STEP_RIGHT);
export const pickOfBrake = (isOn) => (isOn ? BRAKE_ON : BRAKE_OFF);
export const hasJump = ({ helm }) => (helm.wormhole & CAN_JUMP) > 0;
export const canJump = (space) => hasJump(space) && (space.helm.night >= 1 || space.helm.again > 0) && !space.over && !space.still;
/** Where the wormhole really goes when one points there: not into the storm. */
export function calmAt({ x, y }, storm) {
  const part = Math.min(1, Math.max(0, storm - INSIDE) / Math.max(1, Math.hypot(x, y)));
  return { x: x * part, y: y * part };
}
/** How a push says a point in space: `pick`, and `x` and `y` from -1 to 1. */
export function pushOfJump({ x, y }) {
  const most = (MOST + 1) * FINER - 1, [i, k] = [x, y].map((at) => Math.max(0, Math.min(most, Math.round(((at / FAR + 1) / 2) * most)))), cell = (n) => (Math.floor(n / FINER) - MOST / 2) / (MOST / 2);
  return { pick: JUMP + (i % FINER) + (k % FINER) * FINER, x: cell(i), y: cell(k) };
}

export function helm(view, { drawSign }) {
  const { c } = view, middle = [WIDE / 2, DEEP / 2];
  let was = null, arrivedAt = -Infinity, blinkedAt = -Infinity, lag = 0, blaze = 0, side = 1, bow = 0;

  /** Stars of somewhere else that fall into the middle, drawn as short lines, the longer the nearer they are to the edge. */
  function drawDepth(reach, now, much) {
    c.lineCap = "round";
    for (let i = 0; i < 90; i++) {
      const chance = (Math.sin(i * 91.7) * 4378.5) % 1, part = ((isStill() ? 0 : now / 1500) + 1 + chance) % 1, far = reach * (1 - part) ** 0.8, way = i * 2.4 + part * 1.6;
      c.globalAlpha = much * Math.sin(part * Math.PI) * (0.35 + 0.65 * ((i * 7) % 5) / 4);
      c.strokeStyle = i % 4 ? `rgb(${PALE})` : "#fff";
      c.lineWidth = 0.25 + 0.5 * (far / reach);
      c.beginPath();
      c.arc(middle[0], middle[1], far, way, way + 0.05 + 0.16 * (1 - part));
      c.stroke();
    }
  }

  /** The mouth of the wormhole around the ship, `size` of it open. */
  function drawMouth(size, much, now) {
    const [x, y] = middle, reach = WIDEST * size;
    if (reach < 1) return;
    c.save();
    const dark = c.createRadialGradient(x, y, 0, x, y, reach);
    for (const [at, alpha] of [[0, 0.92], [0.7, 0.85], [0.95, 0.55], [1, 0]]) dark.addColorStop(at, `rgb(4 7 12 / ${alpha * much})`);
    c.fillStyle = dark;
    c.beginPath();
    c.arc(x, y, reach, 0, 7);
    c.fill();
    c.globalCompositeOperation = "lighter";
    drawDepth(reach * 0.97, now, much);
    c.globalAlpha = much;
    const glow = c.createRadialGradient(x, y, reach * 0.72, x, y, reach * 1.16);
    for (const [at, alpha] of [[0, 0], [0.5, 0.18], [0.63, 0.75], [0.7, 0.3], [1, 0]]) glow.addColorStop(at, `rgb(${PALE} / ${alpha})`);
    c.fillStyle = glow;
    c.beginPath();
    c.arc(x, y, reach * 1.16, 0, 7);
    c.fill();
    // Its edge is torn and never still.
    c.strokeStyle = "#f4fbff";
    for (const [wide, shift] of [[1.1, 0], [0.5, 2]]) {
      c.lineWidth = wide;
      c.beginPath();
      for (let i = 0; i <= 120; i++) {
        const way = (i / 120) * Math.PI * 2, time = isStill() ? 0 : now / 240, far = reach * (1 + 0.012 * Math.sin(way * 9 + time + shift) + 0.009 * Math.sin(way * 17 - time * 1.7 + shift));
        c.lineTo(x + Math.cos(way) * far, y + Math.sin(way) * far);
      }
      c.stroke();
    }
    c.restore();
  }

  /** The flames of the jets on one side, -1 for the upper one. */
  function drawJets(way, much, isLong, now) {
    const flicker = isStill() ? 1 : 1 + 0.08 * Math.sin(now / 17) + 0.05 * Math.sin(now / 7), long = (isLong ? LONG : SHORT) * much * flicker;
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const [x, top] of isLong ? JETS : [JETS[0], JETS[3]]) for (const [wide, color, hot] of isLong ? [[1, "#ff4a26", 0.4], [0.7, "#ff8a3c", 0.45], [0.38, "#ffe2b8", 0.7]] : [[0.5, "#ff8a3c", 0.5], [0.28, "#ffe2b8", 0.9]]) {
      const y = way < 0 ? top : DEEP - top, light = c.createLinearGradient(0, y, 0, y + way * long);
      light.addColorStop(0, color);
      light.addColorStop(0.5, `${color}90`);
      light.addColorStop(1, `${color}00`);
      c.fillStyle = light;
      c.globalAlpha = hot * Math.min(1, much * 1.4);
      c.beginPath();
      c.moveTo(x - 2.5 * wide, y);
      c.quadraticCurveTo(x - 15 * wide, y + way * long * 0.5, x - 7 * wide, y + way * long * (0.7 + 0.3 * wide));
      c.lineTo(x + 7 * wide, y + way * long * (0.7 + 0.3 * wide));
      c.quadraticCurveTo(x + 15 * wide, y + way * long * 0.5, x + 2.5 * wide, y);
      c.fill();
    }
    c.restore();
  }

  return {
    /** Call it for every frame, before anything is drawn. Says how far the ship is ahead of the camera to its side, in units, as the sidestep would not be seen otherwise. */
    move(ship, { helm, heading }, seconds) {
      const moved = was ? [ship.x - was.x, ship.y - was.y] : [0, 0], far = Math.hypot(...moved), isBlink = was && helm.step > 0 && far > 40, isJump = was && far > 60 && !isBlink;
      was = { x: ship.x, y: ship.y };
      if (isJump) arrivedAt = performance.now();
      // A blink is a small one, and only its mouth closes behind the ship.
      if (isBlink) blinkedAt = performance.now();
      if (helm.step > 0 && !isJump && !isBlink) lag += (moved[1] * Math.cos(heading) - moved[0] * Math.sin(heading)) * 0.9;
      lag *= Math.exp(-seconds * (helm.step > 0 ? 1.2 : 5));
      const isFirst = helm.step > 0.5;
      if (helm.step > 0) side = isFirst === helm.isLeft ? 1 : -1;
      blaze += ((helm.step > 0 ? 1 : 0) - blaze) * (1 - Math.exp(-seconds * (helm.step > 0 ? 30 : 9)));
      bow += ((helm.isRamming ? 1 : 0) - bow) * (1 - Math.exp(-seconds * 6));
      return { lag };
    },
    /** Below the ship: the mouth of the wormhole, the flames, and where the ship was a moment ago when it slips through everything. `drawHull` draws it as much as one says. */
    drawBelow({ helm }, now, drawHull) {
      const since = now - arrivedAt;
      if (helm.opens > 0) drawMouth(1 - (1 - helm.opens) ** 2.4, Math.min(1, helm.opens * 3), now);
      else if (since < CLOSES) drawMouth((1 - since / CLOSES) ** 1.6, 1, now);
      if (now - blinkedAt < CLOSES) drawMouth(0.8 * (1 - (now - blinkedAt) / CLOSES) ** 1.6, 0.8, now);
      if (blaze > 0.03) drawJets(side, blaze, (helm.thrusters & BACKBLAST) > 0, now);
      if (helm.step > 0 && helm.thrusters & SLIPS_BY) for (const part of [0.9, 0.6, 0.3]) {
        c.save();
        c.translate(0, -lag * part);
        drawHull(0.34 * (1 - part) + 0.06);
        c.restore();
      }
    },
    /** Above it: what glows in front of the bow when it is fast enough to crush something. */
    drawAbove(now) {
      if (bow < 0.02) return;
      const [, y] = middle, beat = isStill() ? 1 : 1 + 0.05 * Math.sin(now / 40);
      c.save();
      c.globalCompositeOperation = "lighter";
      for (const [wide, color, much] of [[5, "#ff4a26", 0.22], [2.4, "#ff8a3c", 0.4], [0.8, "#ffe2b8", 0.85]]) {
        const light = c.createLinearGradient(66, 0, 112, 0);
        light.addColorStop(0, `${color}00`);
        light.addColorStop(1, color);
        c.strokeStyle = light;
        c.globalAlpha = much * bow;
        c.lineWidth = wide * beat;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(66, y - 24);
        c.quadraticCurveTo(108, y - 19, 111, y);
        c.quadraticCurveTo(108, y + 19, 66, y + 24);
        c.stroke();
      }
      c.restore();
    },
    /** The light as one comes out at the other end, over everything. */
    drawLight(now) {
      const since = now - arrivedAt;
      if (since >= LIGHT) return;
      c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      c.fillStyle = `rgb(${PALE} / ${(isStill() ? 0.25 : 0.8) * (1 - Math.max(0, since) / LIGHT) ** 2})`;
      c.fillRect(0, 0, view.width, view.height);
    },
    /** For whoever steers: a small sign for each thing that they can do, with its key, and a ring that fills up until it is ready. */
    drawSigns({ helm, fit }, dashLoad, isTouch) {
      const all = [{ kind: "brake", key: "X", part: helm.isAuto ? 1 : 0, isLit: helm.isAuto }];
      if (helm.thrusters > 0) all.push({ kind: "step", key: "SPACE", part: helm.steps > 0 ? 1 : helm.next, count: helm.thrusters & TWICE ? helm.steps : 0 });
      if (helm.wormhole & CAN_JUMP) all.push({ kind: "jump", key: "M", part: helm.again > 0 ? 1 : helm.night, runs: helm.again });
      if (helm.canDash) all.push({ kind: "dash", key: "CLICK", part: 1 - fit.dash / dashLoad });
      if (helm.engines & WHIP_ROUND) all.push({ kind: "whip", key: "S", part: helm.whip, isLit: helm.isWhipping });
      // On a phone, the buttons say it, and only the wormhole has none.
      const shown = isTouch ? all.filter(({ kind }) => kind === "jump") : all, apart = 66;
      c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      shown.forEach(({ kind, key, part, count, runs, isLit }, i) => {
        const x = view.width / 2 + (i - (shown.length - 1) / 2) * apart, y = view.height - (isTouch ? 40 : 84), isReady = part >= 1, color = runs > 0 || isLit ? "#ffb070" : isReady ? "#eadccb" : "#8b867c";
        c.fillStyle = kind === "brake" && isLit ? "#6b2a14e0" : "#0b0c0fd0";
        c.beginPath();
        c.arc(x, y, 21, 0, 7);
        c.fill();
        c.lineWidth = 2.5;
        c.strokeStyle = "#eadccb30";
        c.stroke();
        c.strokeStyle = color;
        c.beginPath();
        c.arc(x, y, 21, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, runs || part)));
        c.stroke();
        drawSign(kind, x, y, 24, color, 2);
        for (let k = 0; k < count; k++) {
          c.fillStyle = "#ffe2b8";
          c.beginPath();
          c.arc(x + (k - (count - 1) / 2) * 9, y - 29, 2.6, 0, 7);
          c.fill();
        }
        if (isTouch) return;
        c.font = "12px Anton, sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.lineWidth = 3;
        c.strokeStyle = "#0b0c0f";
        c.strokeText(key, x, y + 35);
        c.fillStyle = color;
        c.fillText(key, x, y + 35);
      });
    },
  };
}

/** On the map, for whoever steers: where the wormhole would go, and as long as it isn't ready, how far it is. `on` says where a place in space is on the screen, and `one` how large a unit is. */
export function drawTarget(c, { helm }, ship, to, on, one, now) {
  const [x, y] = on(to), [sx, sy] = on(ship), isReady = helm.night >= 1 || helm.again > 0, beat = isStill() ? 0 : Math.sin(now / 260), reach = 13 + beat;
  c.save();
  c.strokeStyle = `rgb(${PALE} / ${isReady ? 0.95 : 0.35})`;
  c.lineWidth = 1.2;
  c.setLineDash([2, 5]);
  c.beginPath();
  c.moveTo(sx, sy);
  c.lineTo(x, y);
  c.stroke();
  c.setLineDash([]);
  if (isReady) {
    const light = c.createRadialGradient(x, y, 0, x, y, reach * 1.7);
    for (const [at, alpha] of [[0, 0.05], [0.55, 0.35], [1, 0]]) light.addColorStop(at, `rgb(${PALE} / ${alpha})`);
    c.fillStyle = light;
    c.fillRect(x - reach * 2, y - reach * 2, reach * 4, reach * 4);
  }
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x, y, reach, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, Math.min(1, helm.again || helm.night)));
  c.stroke();
  // What the undertow would drag along
  if (isReady && helm.wormhole & DRAGS_ALONG) {
    c.strokeStyle = `rgb(${PALE} / 0.5)`;
    c.lineWidth = 1;
    c.beginPath();
    c.arc(sx, sy, 130 * one, 0, 7);
    c.stroke();
  }
  c.restore();
}
