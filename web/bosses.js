// The large ones: how they look, their names and what is left of them at the top of the screen, and where they are when one can't see them. What they do is in `live/bosses.blood`.

import { cracks, dice, soot } from "./fire.js";
import { MAKES } from "./guns.js";
import { el } from "./kit.js";
import { isStill, load } from "./paint.js";
import { stakeOf } from "./score.js";
import { DEEP, WIDE } from "./ship.js";
import { boom, held as stopped, hit, play, wave } from "./sound.js";
import { GOOD, suit } from "./suits.js";
import { readWoe, woes } from "./woe.js";

/** The kinds, in the order of `Kind` in live/bosses.blood, and how they are called, as in docs/world.md. */
export const KINDS = ["raider", "sentinel", "nest", "maw", "leviathan"], NAMES = { raider: "Raider", sentinel: "Sentinel", nest: "Ticks", maw: "Maw", leviathan: "Leviathan" };
/** How often one at a place has come back, stronger each time, as a number after its name, or nothing for the first. */
const rankOf = (rank) => (rank ? ` ${["", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][rank] ?? rank + 1}` : "");
const nameOf = ({ kind, isTimed, rank }) => (kind === "nest" && isTimed ? "Nest" : NAMES[kind]) + rankOf(rank);
/** What to do about their big attacks, as one would shout it. It is below the name as long as it helps. */
const SHOUTS = { raider: "Shoot the missiles!", sentinel: "Fly ahead of the beam!", nest: "Break the glowing sacs!", maw: "Burn away from it!", leviathan: "Break a glowing piece!" };
/** The same while its shield is up, which says what breaks that, and right after it broke. */
const BREAKS = { raider: "Shoot its launchers!", sentinel: "Get behind it!", nest: "Break all its sacs!", maw: "Cannon into its mouth!", leviathan: "Break the glowing piece!" }, WEAK = "Shield down! Hit it!";
/** What those have for armor, as `Boss.armor` in live/armor.blood says. Only the cannon gets into a mouth. */
const SOFT = { raider: "light", sentinel: "medium", nest: "light", maw: "mouth", leviathan: "medium" };
/** The same while one gets ready for a pulse, which goes out so far (`PULSE_FLIES` times `PULSE_STEP` in live/bosses.blood). Nobody gets away from the leviathan. */
const PULSE = { shout: "EMP! Get away from it!", held: "EMP! Hold on!", reach: 180 };
/** How they look from straight above, with the front to the right: so many pixels for a unit, the pixel that they turn around, and a place that glows, `[x, y, reach]`. They are as large as `build_of` in live/bosses.blood says, and `size` times that. */
const FOES = {
  raider: { parts: { all: ["raider", 894.7, 392.8] }, scale: 23.667, heat: [-23.97, -10.78, 4.84] },
  sentinel: { parts: { all: ["sentinel", 616.9, 644] }, scale: 27.41, heat: [-9.42, 0, 4.26] },
  maw: { parts: { all: ["maw", 672.7, 509.6], asleep: ["maw-asleep", 675.9, 485.1] }, scale: 30.392, heat: [0, 0, 3.11] },
  nest: { parts: { all: ["tick", 195.1, 214], whole: ["nest", 708, 707], torn: ["nest-torn", 708, 707] }, scale: 57.931, nestScale: 52.53 },
  leviathan: { parts: { head: ["leviathan-head", 338.4, 283], body0: ["leviathan-body0", 254.4, 327], body1: ["leviathan-body1", 162, 327], body2: ["leviathan-body2", 252.3, 327], body3: ["leviathan-body3", 249.9, 327], tail: ["leviathan-tail", 754, 247] }, scale: 15.63 },
};
/** The body of the leviathan, as in live/bosses.blood: `BODY_LONG`, `PIECE_FIRST`, `PIECE_NEXT` and `PIECE_REACH`. A segment is drawn every `STEP`, which fits to where the warm pieces are, and all of it so much larger than its picture. */
const LONG = 470, FIRST = 58, NEXT = 72, WARM = 10, STEP = 24, LARGE = 1.72, TAIL = 418;
/** Where the sacs of a nest are, as `SAC_OFF` and `SAC_REACH` there. */
const SAC_OFF = 8.5, SAC_REACH = 3.3;
/** The tubes of the raider, as `TUBES`, `APART` and `FANS` there, how far the mouth of a sentinel is from its middle, and how far its beam can get. */
const TUBES = 6, APART = 17, FANS = 1, EYE = 17.7, BEAM = 240, SWEEPS = 0.24 * 11.5;
/** The launchers of a raider behind its shield, as `LAUNCHERS`, `LAUNCHER_APART` and `LAUNCHER_REACH` there, and how far to each side of its back one is behind a sentinel, from `BEHIND_IT`. */
const LAUNCHERS = 4, LAUNCHER_APART = 11, LAUNCHER_REACH = 3.4, BEHIND = Math.acos(0.35);
/** Their shields: where the middle is, and half as long and half as wide, a bit more than `build_of` there. The one of the leviathan lies along both sides of its body, so far from the middle of that. */
const SHIELDS = { raider: [0, 38, 17], sentinel: [3, 28, 25], nest: [0, 16, 16], maw: [1, 24, 18] }, ALONG = 19;
/** How many ticks a small nest is at the start. */
const TICKS = 13;
/** The places on the map, in the order of `what` in `place_at` there, 16 pixels for a unit, with the lamp that is on as long as someone guards it: `[x, y, reach]`. */
const PLACES = [["Camp", "raider", [0, 0, 9]], ["Station", "station", [0, 0, 11]], ["Rocks", "rocks", null], ["Wreck", "wreck", [0, 0, 11]], ["Yard", "yard", [-24.6, 0, 9]], ["Barge", "barge", [0, 0, 8]]];
/** The picture of a part, from when it is first needed. The one of a maw that sleeps is older and has another name. */
const pictureOf = (part) => (part[3] ??= load(part[0] === "maw-asleep" ? "maw-asleep.webp" : `foe-${part[0]}.webp`));

/** The numbers of the bosses, in the order of `put_bosses` in Blood: `x`, `y`, `angle` and `way` count from our deck, and `at` is where it is in space. `act` is 1 while it gets ready for its big attack and 2 while that goes on, `done` how much of
 * that is over, `way` where it goes, `reach` how far the beam gets or how wide the ring is, and `parts` what is left of each sac or piece. `pulse` is how far it is with getting ready to turn something of ours off, from 0 to 1, and `ring` how far that has gone out.
 * `stage` is how many shields it has raised so far, `isShut` whether the last one is still up, and `weak` how much is left of the time after one broke, from 1 to 0. */
export const readBosses = (next) => Array.from({ length: next() }, () => ({
  id: next(), kind: KINDS[next()], isTimed: next() === 1, isAwake: next() === 1, rank: next(), x: next(), y: next(), vx: next(), vy: next(), angle: next(), hull: next(), at: { x: next(), y: next() },
  size: next(), act: next(), done: next(), way: next(), reach: next(), parts: [next(), next(), next(), next(), next()], pulse: next(), ring: next(), stage: next(), isShut: next() === 1, weak: next(), woe: readWoe(next),
}));
/** The places, which stay where they are in space. */
export const readPlaces = (next) => Array.from({ length: next() }, () => ({ what: next(), x: next(), y: next(), isGuarded: next() === 1, isKnown: next() === 1, rank: next() }));

/** Marks for the map: red for those that are after us, pale for the places where one waits, and a small dot where nobody is any more. Of a place that the radar hasn't found yet, one only knows that there is something. */
export const bossMarks = ({ bosses, places }) => [
  ...places.map(({ what, x, y, isGuarded, isKnown, rank }) => (!isKnown ? { x, y, isHidden: true } : isGuarded ? { x, y, name: PLACES[what][0] + rankOf(rank), color: "#eadccb", size: 7 } : { x, y, color: "#eadccb60", size: 3 })),
  ...bosses.filter(({ hull, isAwake }) => hull > 0 && isAwake).map((one) => ({ ...one.at, name: nameOf(one), color: "#ff4258", size: one.isTimed ? 9 : 7, isUrgent: one.isTimed })),
];

/** A place on the leviathan, so far behind its head, and which way it looks there. */
function along({ x, y, way, reach }, behind) {
  const at = way - behind / reach;
  return [x + (Math.cos(at) - Math.cos(way)) * reach, y + (Math.sin(at) - Math.sin(way)) * reach, at + Math.PI / 2];
}
/** Where one of its parts is on our deck. */
function partAt(boss, i) {
  if (boss.kind === "leviathan") return along(boss, FIRST + NEXT * i);
  const way = boss.angle + (boss.kind === "nest" ? (i * Math.PI * 2) / 5 : 0), far = boss.size * (boss.kind === "raider" ? (i - (LAUNCHERS - 1) / 2) * LAUNCHER_APART : boss.kind === "sentinel" ? FOES.sentinel.heat[0] : SAC_OFF);
  return [boss.x + Math.cos(way) * far, boss.y + Math.sin(way) * far];
}
/** Somewhere on one that burns, on our deck, for its flames. */
export function burningAt(boss) {
  if (boss.kind === "leviathan") return along(boss, Math.random() * LONG).slice(0, 2).map((at) => at + (Math.random() - 0.5) * 16);
  const far = (Math.random() - 0.5) * 40 * boss.size, aside = (Math.random() - 0.5) * 18 * boss.size;
  return [boss.x + Math.cos(boss.angle) * far - Math.sin(boss.angle) * aside, boss.y + Math.sin(boss.angle) * far + Math.cos(boss.angle) * aside];
}

/** How far around its middle each burns. */
const BURNS = { raider: 13, sentinel: 15, nest: 9, maw: 12, leviathan: 11 };

export function bosses(main, view, { halo, jag }) {
  const { c } = view, drawWoe = woes(c, { jag });
  /** When each of them was last alive. */
  const shown = new Map();
  const light = (draw) => {
    c.save();
    c.globalCompositeOperation = "lighter";
    draw();
    c.restore();
  };

  function drawBoss(boss, now) {
    const { id, kind, x, y, angle, hull, size, isAwake, isTimed, act, done } = boss, foe = FOES[kind], state = shown.get(id) ?? { aliveAt: now };
    shown.set(id, state);
    if (hull > 0) state.aliveAt = now;
    // Nobody sees it from here.
    if (Math.hypot(x - WIDE / 2, y - DEEP / 2) > 700) return;
    // What is lost burns out.
    const gone = Math.max(0, 1 - Math.max(0, now - state.aliveAt - 1000) / 1800);
    const part = (one, px, py, way, much = 1, alpha = 1, scale = foe.scale) => {
      const picture = pictureOf(one), unit = scale / much;
      if (!picture.naturalWidth) return;
      c.save();
      c.translate(px, py);
      c.rotate(way);
      c.globalAlpha = alpha * gone;
      c.imageSmoothingQuality = "high";
      c.drawImage(picture, -one[1] / unit, -one[2] / unit, picture.naturalWidth / unit, picture.naturalHeight / unit);
      c.restore();
    };
    if (kind === "leviathan") return drawLeviathan(boss, foe, part, now);
    if (kind === "nest" && isTimed) return drawNest(boss, foe, part, now);
    if (kind === "nest") {
      const left = Math.max(hull > 0 ? 1 : 0, Math.ceil(hull * TICKS));
      for (let i = 0; i < left; i++) {
        // They swarm around the middle, each on a way of its own, and look at us.
        const way = i * 2.4 + Math.sin(now / 900 + i * 1.7) * 0.3, far = i ? 3.6 * Math.sqrt(i) + Math.sin(now / 600 + i * 2.1) * 0.9 : 0;
        part(foe.parts.all, x + Math.cos(way) * far, y + Math.sin(way) * far, angle + Math.sin(now / 340 + i * 3) * 0.25);
      }
      return;
    }
    // A maw at its place is a rock like the others, until it wakes up.
    if (kind === "maw" && !isAwake) return part(foe.parts.asleep, x, y, angle);
    const shakes = kind === "maw" && act === 2 && !isStill() ? 0.35 : 0;
    part(foe.parts.all, x + Math.sin(now / 23) * shakes, y + Math.cos(now / 19) * shakes, angle, size * (kind === "maw" && act === 2 ? 1.05 : 1));
    if (!(hull > 0)) return;
    drawWoe(boss.woe, x, y, BURNS[kind] * size, id, now);
    // The warm spot, where a shell does the most. A mouth that is open is all of it.
    const [hx, hy, reach] = foe.heat, opens = kind === "maw" ? (act === 1 ? done : act === 2 ? 1 : 0) : 0, [wx, wy] = [x + (hx * Math.cos(angle) - hy * Math.sin(angle)) * size, y + (hx * Math.sin(angle) + hy * Math.cos(angle)) * size];
    if (kind === "raider" && boss.isShut) drawLaunchers(boss, now);
    halo(wx, wy, reach * size * (2.6 + opens * 2), "#ff6a2c", 0.3 + 0.08 * Math.sin(now / 420) + opens * 0.35);
    if (opens) halo(wx, wy, reach * size * 1.6 * opens, "#ffe2b8", 0.6 * opens);
    c.globalAlpha = 1;
  }

  /** The hatches along the back of a raider that are open while its shield is up, each with two tubes. What is shot stays dark. */
  function drawLaunchers(boss, now) {
    const unit = boss.size * LAUNCHER_REACH;
    for (let i = 0; i < LAUNCHERS; i++) {
      const [px, py] = partAt(boss, i), left = boss.parts[i], beat = 0.5 + 0.5 * Math.sin(now / 190 + i * 1.6);
      c.save();
      c.translate(px, py);
      c.rotate(boss.angle);
      c.globalAlpha = 1;
      c.fillStyle = "#0b0c0f";
      c.fillRect(-unit * 0.85, -unit * 0.75, unit * 1.7, unit * 1.5);
      c.fillStyle = left > 0 ? "#4a4d55" : "#1b1c20";
      c.fillRect(-unit * 0.72, -unit * 0.62, unit * 1.44, unit * 1.24);
      for (const side of [-1, 1]) {
        c.fillStyle = left > 0 ? "#ff6a2c" : "#060607";
        c.beginPath();
        c.arc(0, side * unit * 0.3, unit * 0.22, 0, 7);
        c.fill();
      }
      c.restore();
      if (left > 0) light(() => {
        halo(px, py, unit * 1.9, "#ff4a26", (0.4 + 0.3 * beat) * (left < 0.5 && !isStill() ? 0.55 + 0.45 * Math.sin(now / 45 + i) : 1));
        halo(px, py, unit * 0.7, "#ffe2b8", 0.5);
      });
    }
    c.globalAlpha = 1;
  }

  /** Whole, and over it, where a sac is torn, that part of the other picture. */
  function drawNest({ x, y, angle, hull, size, parts }, foe, part, now) {
    const isBare = parts.every((left) => left <= 0), way = angle;
    part(isBare ? foe.parts.torn : foe.parts.whole, x, y, way, size, 1, foe.nestScale);
    if (!isBare) parts.forEach((left, i) => {
      if (left > 0) return;
      const from = way + ((i - 0.5) * Math.PI * 2) / 5;
      c.save();
      c.beginPath();
      c.arc(x, y, 20 * size, from, from + (Math.PI * 2) / 5);
      c.arc(x, y, 2.6 * size, from + (Math.PI * 2) / 5, from, true);
      c.clip();
      part(foe.parts.torn, x, y, way, size, 1, foe.nestScale);
      c.restore();
    });
    if (!(hull > 0)) return;
    light(() => {
      if (isBare) return halo(x, y, 8 * size, "#ff6a2c", 0.5 + 0.12 * Math.sin(now / 300));
      parts.forEach((left, i) => {
        const [px, py] = partAt({ kind: "nest", x, y, angle, size }, i);
        // They swell before something comes out, and flicker when there is little left of them.
        if (left > 0) halo(px, py, SAC_REACH * size * (1.7 + 0.25 * Math.sin(now / 380 + i * 1.3)), "#ff4a26", (0.3 + 0.12 * Math.sin(now / 380 + i * 1.3)) * (left < 0.5 && !isStill() ? 0.55 + 0.45 * Math.sin(now / 45 + i) : 1));
      });
    });
    c.globalAlpha = 1;
  }

  /** It lies in a ring around our ship, its head first. */
  function drawLeviathan(boss, foe, part, now) {
    const { hull, parts, act, isShut } = boss, moves = isStill() ? 0 : 1;
    /** It winds as it swims, less the tighter it holds us. */
    const at = (behind) => {
      const [px, py, way] = along(boss, behind), wave = moves * Math.min(1, behind / 90) * (act === 2 ? 1 : 2.4) * Math.sin(behind / 34 - now / 420), out = way - Math.PI / 2;
      return [px + Math.cos(out) * wave, py + Math.sin(out) * wave, way];
    };
    /** Smaller towards its tail. */
    const sizeOf = (behind) => LARGE * (1 - 0.22 * (behind / LONG));
    const ends = [...Array.from({ length: (TAIL - 10) / STEP }, (_, n) => 10 + STEP * (n + 1)).reverse()];
    part(foe.parts.tail, ...at(TAIL), sizeOf(TAIL));
    for (const behind of ends) {
      const i = (behind - FIRST) / NEXT, isPart = Number.isInteger(i) && i >= 0 && i < parts.length, isWhole = isPart && parts[i] > 0, [px, py, way] = at(behind);
      // Behind its shield it hides all but one of them.
      part(isWhole ? foe.parts.body1 : isPart && !isShut ? foe.parts.body2 : foe.parts[(behind / STEP) % 2 > 1 ? "body3" : "body0"], px, py, way, sizeOf(behind));
      if (!isPart || (isShut && !isWhole)) continue;
      if (!isWhole) {
        // Burnt out, with some heat left in its cracks
        c.save();
        c.translate(px, py);
        c.rotate(way + i);
        c.globalAlpha = 0.9;
        c.drawImage(soot, -11, -11, 22, 22);
        c.globalCompositeOperation = "lighter";
        c.drawImage(cracks, -9, -9, 18, 18);
        c.restore();
      } else if (hull > 0) light(() => {
        const beat = 0.5 + 0.5 * Math.sin(now / (act === 2 ? 170 : 420) + i), weak = parts[i] < 0.5 && moves ? 0.6 + 0.4 * Math.sin(now / 45 + i) : 1;
        halo(px, py, WARM * (1.5 + 0.35 * beat), "#ff4a26", (0.38 + 0.3 * beat) * weak);
        halo(px, py, WARM * 0.6, "#ffe2b8", 0.35 * weak);
      });
    }
    part(foe.parts.head, ...at(0), LARGE);
    c.globalAlpha = 1;
  }

  // ---- Their big attacks ----

  /** So thick that one can see it from out here. */
  const thin = (units) => Math.max(units, 1.4 / view.scale);

  /** What lies over the ship: the raider's tubes, the beam, and what the maw sucks in. */
  function drawAttacks({ bosses, seconds }, now) {
    for (const boss of bosses) if (boss.act > 0 && boss.hull > 0 && boss.isTimed) ({ raider: drawTubes, sentinel: drawBeam, maw: drawPull })[boss.kind]?.(boss, now, seconds);
    for (const boss of bosses) if (boss.hull > 0 && (boss.isShut || boss.weak > 0)) drawShut(boss, now);
    for (const boss of bosses) if (boss.pulse || boss.ring) drawPulse(boss, now);
    c.globalAlpha = 1;
  }

  /** The shield around one, which nothing goes through, and a pale ring around each thing that breaks it. After that, it glows from inside for as long as it is weak. */
  function drawShut(boss, now) {
    const { kind, x, y, angle, size, isShut, weak, way, reach, parts, act } = boss, time = isStill() ? 0 : now;
    if (!isShut) {
      const much = Math.min(1, weak * 4) * (0.6 + 0.4 * Math.sin(now / 90));
      return light(() => {
        if (kind !== "leviathan") return halo(x, y, SHIELDS[kind][1] * size * 1.1, "#ff6a2c", 0.55 * much);
        for (let behind = 20; behind < LONG; behind += 40) halo(...along(boss, behind).slice(0, 2), 26, "#ff6a2c", 0.45 * much);
      });
    }
    c.save();
    c.lineCap = "butt";
    /** Its outline, or one so much further out. */
    const edge = (grow) => {
      c.beginPath();
      if (kind !== "leviathan") {
        const [mid, long, deep] = SHIELDS[kind];
        return c.ellipse(x + Math.cos(angle) * mid * size, y + Math.sin(angle) * mid * size, long * size + grow, deep * size + grow, angle, 0, Math.PI * 2);
      }
      const mx = x - Math.cos(way) * reach, my = y - Math.sin(way) * reach, tail = way - LONG / reach, head = way + 22 / reach;
      c.arc(mx, my, reach + ALONG + grow, tail, head);
      c.arc(mx, my, Math.max(1, reach - ALONG - grow), head, tail, true);
      c.closePath();
    };
    c.globalCompositeOperation = "lighter";
    c.fillStyle = "#ff4258";
    c.globalAlpha = 0.07 + 0.02 * Math.sin(time / 300);
    edge(0);
    c.fill();
    c.strokeStyle = "#ff4258";
    for (const [wide, alpha] of [[3.2, 0.16], [0.7, 0.85]]) {
      c.globalAlpha = alpha;
      c.lineWidth = thin(wide);
      c.stroke();
    }
    // Something runs around it, so that one sees that it is alive.
    c.strokeStyle = "#ffb0a0";
    c.globalAlpha = 0.8;
    c.lineWidth = thin(0.5);
    c.setLineDash([7, 26]);
    c.lineDashOffset = -time / 40;
    edge(1.6);
    c.stroke();
    c.setLineDash([]);
    c.globalCompositeOperation = "source-over";
    if (kind === "sentinel") {
      // Where we have to be
      const back = angle + Math.PI, fan = c.createRadialGradient(x, y, 20, x, y, 130);
      fan.addColorStop(0, "#eadccb");
      fan.addColorStop(1, "#eadccb00");
      c.fillStyle = fan;
      c.globalAlpha = 0.16;
      c.beginPath();
      c.moveTo(x, y);
      c.arc(x, y, 130, back - BEHIND, back + BEHIND);
      c.fill();
    }
    const wide = { raider: LAUNCHER_REACH * size, sentinel: FOES.sentinel.heat[2] * size, nest: SAC_REACH * size, leviathan: WARM }[kind];
    const marks = kind === "maw" ? (act > 0 ? [[x, y, 13]] : []) : parts.flatMap((left, i) => (left > 0 ? [[...partAt(boss, i).slice(0, 2), wide * 1.45]] : []));
    c.strokeStyle = "#f6ede0";
    c.lineWidth = thin(0.45);
    c.globalAlpha = 0.75 + 0.25 * Math.sin(now / 160);
    for (const [px, py, far] of marks) {
      for (let i = 0; i < 4; i++) {
        const from = time / 900 + (i * Math.PI) / 2;
        c.beginPath();
        c.arc(px, py, far, from, from + 0.95);
        c.stroke();
      }
    }
    c.restore();
  }

  /** Before it, rings in red fall in on whoever does it, and one says how far it will get. Then one torn pale ring goes out, with bolts in it. */
  function drawPulse({ x, y, pulse, ring }, now) {
    if (pulse) {
      c.save();
      c.strokeStyle = "#ff4258";
      c.lineWidth = thin(0.3);
      c.globalAlpha = 0.2 + 0.5 * pulse;
      c.setLineDash([5, 3]);
      c.beginPath();
      c.arc(x, y, PULSE.reach, 0, 7);
      c.stroke();
      c.setLineDash([]);
      for (let i = 0; i < 3; i++) {
        const part = (pulse * 4 + i / 3) % 1;
        c.globalAlpha = 0.6 * pulse * part;
        c.beginPath();
        c.arc(x, y, 14 + 70 * (1 - part), 0, 7);
        c.stroke();
      }
      c.restore();
      return light(() => {
        halo(x, y, 10 + 26 * pulse, "#7fc0ff", 0.7 * pulse);
        halo(x, y, 4 + 9 * pulse, "#e8f7ff", pulse);
      });
    }
    const left = 1 - ring / PULSE.reach, turns = isStill() ? 0 : Math.floor(now / 45);
    light(() => {
      const glow = c.createRadialGradient(x, y, Math.max(0, ring - 26), x, y, ring + 2);
      glow.addColorStop(0, "#7fc0ff00");
      glow.addColorStop(1, "#7fc0ff70");
      c.globalAlpha = 0.35 + 0.65 * left;
      c.fillStyle = glow;
      c.beginPath();
      c.arc(x, y, ring + 2, 0, 7);
      c.fill();
      for (const [wide, color, off] of [[1.3, "#7fc0ff", 0], [0.5, "#f2fbff", 0], [0.35, "#bfe9ff", 1]]) {
        c.strokeStyle = color;
        c.lineWidth = thin(wide);
        c.beginPath();
        for (let i = 0; i <= 90; i++) {
          const far = ring - off * 7 * dice(i % 90 + turns * 31) + 3 * (dice(i % 90 + turns * 17 + 0.5) - 0.5), way = (i / 90) * Math.PI * 2;
          c.lineTo(x + Math.cos(way) * far, y + Math.sin(way) * far);
        }
        c.stroke();
      }
    });
  }

  /** The tubes of a raider get hot before its missiles come out, and a short dashed line says where each will fly first. */
  function drawTubes({ x, y, act, done, way }, now) {
    const [dx, dy] = [-Math.cos(way), -Math.sin(way)], blinks = act === 1 && done > 0.7 && !isStill() ? 0.6 + 0.4 * Math.sin(now / 35) : 1;
    c.save();
    c.lineCap = "butt";
    c.lineWidth = thin(0.3);
    for (let i = 0; i < TUBES; i++) {
      // Those that are out already are not to come any more.
      if (act === 2 && done * TUBES > i + 0.2) continue;
      const part = (i / (TUBES - 1)) * 2 - 1, aside = (part * (TUBES - 1) * APART) / 2, [px, py] = [x - dy * aside, y + dx * aside], to = Math.atan2(dy, dx) + part * FANS, comes = act === 2 ? 1 : done, long = 10 + 26 * comes, [ex, ey] = [px + Math.cos(to) * long, py + Math.sin(to) * long];
      const line = c.createLinearGradient(px, py, ex, ey);
      line.addColorStop(0, "#ff4258");
      line.addColorStop(1, "#ff425800");
      c.strokeStyle = line;
      c.globalAlpha = (0.15 + 0.6 * comes) * blinks;
      c.setLineDash([3, 2]);
      c.lineDashOffset = -now / 60;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(ex, ey);
      c.stroke();
      c.setLineDash([]);
      c.globalCompositeOperation = "lighter";
      halo(px, py, 2 + 5 * comes, "#ff6a2c", 0.7 * comes * blinks);
      c.globalCompositeOperation = "source-over";
    }
    c.restore();
  }

  /** The beam of a sentinel, and before it, where it will sweep. */
  function drawBeam({ id, x, y, angle, way, size, act, done, reach }, now) {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)], [px, py] = [x + cos * EYE * size, y + sin * EYE * size];
    if (act === 1) {
      // Where it begins, and which way it will go: from there over us
      const us = Math.atan2(DEEP / 2 - y, WIDE / 2 - x), side = Math.sin(us - way) > 0 ? 1 : -1;
      c.save();
      c.translate(x, y);
      for (let i = 0; i < 14; i++) {
        c.globalAlpha = 0.16 * done * (1 - i / 14) * (0.6 + 0.4 * Math.sin(now / 90 - i * 0.7));
        c.fillStyle = "#ff4258";
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, 170, way + (side * i * SWEEPS) / 14, way + (side * (i + 1) * SWEEPS) / 14, side < 0);
        c.fill();
      }
      c.globalAlpha = 0.3 + 0.6 * done;
      c.strokeStyle = "#ff4258";
      c.lineWidth = thin(0.3);
      c.setLineDash([5, 3]);
      c.beginPath();
      c.moveTo(Math.cos(way) * EYE * size, Math.sin(way) * EYE * size);
      c.lineTo(Math.cos(way) * BEAM, Math.sin(way) * BEAM);
      c.stroke();
      c.restore();
      light(() => halo(px, py, 3 + 9 * done, "#ff6a2c", 0.9 * done));
      return;
    }
    const flicker = isStill() ? 1 : 0.88 + 0.08 * Math.sin(now / 31) + 0.06 * Math.sin(now / 17), begins = Math.min(1, done * 30), [ex, ey] = [px + cos * reach, py + sin * reach], isOnUs = reach < BEAM - 2;
    light(() => {
      c.lineCap = "round";
      for (const [wide, color, alpha] of [[9, "#e03a18", 0.16], [5, "#ff4a26", 0.3], [2.4, "#ff8a4a", 0.7], [1, "#ffe2b8", 1]]) {
        const beam = c.createLinearGradient(px, py, px + cos * BEAM, py + sin * BEAM);
        beam.addColorStop(0, color);
        beam.addColorStop(0.75, color);
        beam.addColorStop(1, `${color}00`);
        c.strokeStyle = beam;
        c.globalAlpha = alpha * flicker * begins;
        c.lineWidth = wide * flicker;
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(ex, ey);
        c.stroke();
      }
      halo(px, py, 11, "#ff6a2c", 0.9 * begins);
      halo(px, py, 4, "#ffe2b8", begins);
      if (!isOnUs) return;
      // Where it burns on the hull, it throws sparks.
      halo(ex, ey, 12 * flicker, "#ff6a2c", 0.9);
      halo(ex, ey, 4.5, "#ffe2b8", 1);
      c.strokeStyle = "#ffd9a0";
      c.lineWidth = thin(0.18);
      for (let i = 0; i < 14; i++) {
        const n = Math.floor(now / 160 + i * 0.37) + i * 17, age = (now / 160 + i * 0.37) % 1, to = angle + Math.PI + (dice(n) - 0.5) * 2.4, far = 3 + 12 * dice(n + 0.5) * age;
        c.globalAlpha = 1 - age;
        c.beginPath();
        c.moveTo(ex + Math.cos(to) * far, ey + Math.sin(to) * far);
        c.lineTo(ex + Math.cos(to) * (far + 2), ey + Math.sin(to) * (far + 2));
        c.stroke();
      }
    });
  }

  function drawPull({ x, y, size, act, done }, now) {
    const much = act === 1 ? done * 0.5 : Math.min(1, 0.5 + done * 6), time = now / 1000;
    light(() => {
      c.lineCap = "round";
      for (let i = 0; i < 90; i++) {
        // Dust from all around, that turns as it falls in, faster the nearer it is
        const age = (time * (0.35 + 0.3 * dice(i)) + dice(i + 0.3)) % 1, far = 6 * size + 135 * (1 - age) ** 1.6, before = 6 * size + 135 * (1 - Math.max(0, age - 0.035)) ** 1.6, way = dice(i + 0.7) * Math.PI * 2, spin = (r) => way + 26 / (r + 14);
        c.globalAlpha = much * Math.min(1, age * 4) * 0.55;
        c.strokeStyle = i % 5 ? "#c9b8a8" : "#ff8a4a";
        c.lineWidth = thin(0.16 + 0.2 * dice(i + 0.9));
        c.beginPath();
        c.moveTo(x + Math.cos(spin(before)) * before, y + Math.sin(spin(before)) * before);
        c.lineTo(x + Math.cos(spin(far)) * far, y + Math.sin(spin(far)) * far);
        c.stroke();
      }
    });
  }

  // ---- What just happened ----

  /** Compares with what was there in the last frame. `harm` draws what blows up and shakes the ship. */
  function notice(old, space, harm, now) {
    for (const one of space.bosses) {
      const was = old.bosses.find(({ id }) => id === one.id);
      if (!was) continue;
      // When its shield goes up, or is gone by itself, its parts are whole again or hidden, and nobody broke them.
      const isNew = one.isShut && !was.isShut, isBroken = was.isShut && !one.isShut && one.weak > 0;
      if (isNew) play(stopped, 1);
      if (isBroken) {
        for (let k = 0; k < 14; k++) {
          const far = (SHIELDS[one.kind]?.[1] ?? 0) * one.size, [x, y] = one.kind === "leviathan" ? along(one, (k / 14) * LONG) : [one.x + Math.cos(k * 0.449) * far, one.y + Math.sin(k * 0.449) * far];
          harm.blast({ x, y, at: now + (k % 5) * 45, size: 8 });
        }
        harm.knock(Math.atan2(DEEP / 2 - one.y, WIDE / 2 - one.x), 1, now);
        play(wave, 1);
        play(boom, 0.6);
      }
      if (isBroken || one.isShut === was.isShut) one.parts.forEach((left, i) => {
        if (left > 0 || !(was.parts[i] > 0)) return;
        const [x, y] = partAt(one, i);
        for (let k = 0; k < 4; k++) harm.blast({ x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8, at: now + k * 70, size: k ? 6 : 13 });
        harm.knock(Math.atan2(DEEP / 2 - y, WIDE / 2 - x), 0.6, now);
        play(boom, 0.45);
      });
      if (one.ring && !was.ring) play(wave, 0.8);
      if (one.kind === "raider" && one.act === 2 && was.act === 1) play(boom, 0.4);
      // It has bitten, or choked on what was in its mouth.
      if (one.kind === "maw" && was.act === 2 && one.act === 0 && !isBroken) {
        if (space.hull < old.hull - 100) {
          harm.knock(Math.atan2(DEEP / 2 - one.y, WIDE / 2 - one.x), 2.6, now);
          play(hit, 1);
        } else if (one.hull < was.hull) for (let k = 0; k < 5; k++) harm.blast({ x: one.x + (Math.random() - 0.5) * 14, y: one.y + (Math.random() - 0.5) * 14, at: now + k * 60, size: 12 });
      }
    }
  }

  // ---- The places ----

  /** What is left of the old fleet out there, in units of space. Call it where the storm is drawn too. */
  function drawPlaces({ places }, ship, far, now) {
    for (const { what, x, y, isGuarded } of places) {
      if (Math.hypot(x - ship.x, y - ship.y) > far + 90) continue;
      const [, name, lamp] = PLACES[what], pictures = (PLACES[what][3] ??= [load(`place-${name}.webp`), what === 4 ? load("place-yard-light.webp") : null]);
      c.imageSmoothingQuality = "high";
      for (const picture of pictures) if (picture?.naturalWidth && (picture === pictures[0] || isGuarded)) c.drawImage(picture, x - picture.naturalWidth / 32, y - picture.naturalHeight / 32, picture.naturalWidth / 16, picture.naturalHeight / 16);
      // One warm light, as long as there is something to get
      if (isGuarded && lamp) light(() => halo(x + lamp[0], y + lamp[1], lamp[2], "#ff8a4a", 0.75 + 0.1 * Math.sin(now / 700)));
      c.globalAlpha = 1;
    }
  }

  // ---- At the top of the screen ----

  // Nobody real is in them, and it says so.
  const bars = [0, 1].map(() => {
    const name = el("span", {}), left = el("i", {}), stake = el("strong", {}), guns = el("span", { class: "good", role: "img" }), shout = el("em", { role: "status" }), box = el("section", { class: "threat gone" }, el("p", { role: "status" }, el("b", {}, name), guns, stake, el("small", {}, "NPC")), el("div", { ariaHidden: "true" }, left), shout);
    main.querySelector(".top").append(box);
    return { name, left, box, shout, stake, guns };
  });
  /** Those that are after us. When there are more than two, the ones that came at their time go first. */
  function update({ bosses, over }) {
    for (const id of shown.keys()) if (!bosses.some((one) => one.id === id)) shown.delete(id);
    const here = over ? [] : bosses.filter(({ isAwake, hull }) => isAwake && hull > 0).sort((a, b) => b.isTimed - a.isTimed);
    bars.forEach(({ name, left, box, shout, stake, guns }, i) => {
      const one = here[i];
      box.classList.toggle("gone", !one);
      if (!one) return;
      if (name.textContent !== nameOf(one)) name.textContent = nameOf(one);
      // Which of our guns get through its armor
      const armor = one.isShut ? SOFT[one.kind] : one.isTimed ? "heavy" : "medium";
      if (guns.dataset.armor !== armor) {
        guns.dataset.armor = armor;
        guns.ariaLabel = `Good against it: ${GOOD[armor].map((n) => MAKES[n]?.name ?? "Main cannon").join(", ")}`;
        guns.replaceChildren(...GOOD[armor].map(suit));
      }
      // What beating it adds to the multiplier
      if (stake.textContent !== stakeOf(one)) stake.textContent = stakeOf(one);
      // One that came at its time has three sections, with a mark between them.
      box.classList.toggle("large", one.isTimed);
      box.classList.toggle("shut", one.isShut);
      box.classList.toggle("weak", one.weak > 0);
      const says = one.pulse ? (one.kind === "leviathan" ? PULSE.held : PULSE.shout) : one.isShut ? BREAKS[one.kind] : one.weak > 0 ? WEAK : one.isTimed && (one.act > 0 || (one.kind === "nest" && one.parts.some((left) => left > 0))) ? SHOUTS[one.kind] : "";
      if (shout.textContent !== says) shout.textContent = says;
      left.style.width = `${Math.min(100, one.hull * 100)}%`;
    });
  }

  /** An arrow at the edge of the screen for each that is after us and not on it, larger the nearer it is. */
  function drawEdges({ bosses }, now) {
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    for (const { x, y, hull, isAwake, reach, kind } of bosses) {
      // One that is all around us needs no arrow.
      if (kind === "leviathan" && reach < 130) continue;
      const [px, py] = view.onScreen(x, y), [mx, my] = [view.width / 2, view.height / 2];
      if (!isAwake || !(hull > 0) || (px > 0 && py > 0 && px < view.width && py < view.height)) continue;
      const way = Math.atan2(py - my, px - mx), [ex, ey] = [mx - 26, my - 26], far = Math.min(ex / Math.max(0.001, Math.abs(Math.cos(way))), ey / Math.max(0.001, Math.abs(Math.sin(way)))), near = Math.max(0, 1 - Math.hypot(x - WIDE / 2, y - DEEP / 2) / 400);
      c.save();
      c.translate(mx + Math.cos(way) * far, my + Math.sin(way) * far);
      c.rotate(way);
      c.scale(1 + near * 0.6, 1 + near * 0.6);
      c.globalAlpha = 0.75 + 0.25 * Math.sin(now / 260);
      c.fillStyle = "#ff4258";
      c.strokeStyle = "#0b0c0f";
      c.lineWidth = 2;
      c.beginPath();
      for (const [dx, dy] of [[15, 0], [-8, -11], [-2, 0], [-8, 11]]) c.lineTo(dx, dy);
      c.closePath();
      c.stroke();
      c.fill();
      c.restore();
    }
  }

  return { drawBoss, drawAttacks, drawPlaces, notice, update, drawEdges };
}
