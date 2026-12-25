// The large ones: how they look, their names and what is left of them at the top of the screen, and where they are when one can't see them. What they do is in `live/bosses.blood`.

import { el } from "./kit.js";
import { DEEP, WIDE } from "./ship.js";
import { readWoe, woes } from "./woe.js";

/** The kinds, in the order of `Kind` in live/bosses.blood, and how they are called, as in docs/world.md. */
const KINDS = ["raider", "sentinel", "nest", "maw", "leviathan"], NAMES = { raider: "Raider", sentinel: "Sentinel", nest: "Ticks", maw: "Maw", leviathan: "Leviathan" };
/** How they look from straight above, with the front to the right: so many pixels for a unit, the pixel that they turn around, and a place that glows, `[x, y, reach]`. They are as large as `build_of` in live/bosses.blood says. */
const FOES = {
  raider: { parts: { all: ["raider", 894.7, 392.8] }, scale: 23.667, heat: [-23.97, -10.78, 4.84] },
  sentinel: { parts: { all: ["sentinel", 616.9, 644] }, scale: 27.41, heat: [-9.42, 0, 4.26] },
  maw: { parts: { all: ["maw", 672.7, 509.6] }, scale: 30.392, heat: [0, 0, 3.11] },
  nest: { parts: { all: ["tick", 195.1, 214], fed: ["tick-fed", 195.1, 214] }, scale: 57.931 },
  leviathan: { parts: { head: ["leviathan-head", 338.4, 283], body0: ["leviathan-body0", 254.4, 327], body1: ["leviathan-body1", 162, 327], body2: ["leviathan-body2", 252.3, 327], body3: ["leviathan-body3", 249.9, 327], tail: ["leviathan-tail", 754, 247] }, scale: 15.63 },
};
/** The leviathan from its tail to its head: which part, how far behind the head it follows, and how large it is. */
const SPINE = [["tail", 141.7, 0.775], ["body0", 127.6, 0.8], ["body3", 113.5, 0.825], ["body0", 99.4, 0.85], ["body3", 85.3, 0.875], ["body0", 71.3, 0.9], ["body3", 57.2, 0.925], ["body2", 43.1, 0.95], ["body1", 29, 0.975], ["body0", 15, 1], ["head", 0, 1]];
/** How many ticks a nest is at the start. */
const TICKS = 13;
/** The picture of a part, from when it is first needed. */
const pictureOf = (part) => (part[3] ??= Object.assign(new Image(), { src: `foe-${part[0]}.webp` }));

/** The numbers of the bosses, in the order of `put_bosses` in Blood: `x`, `y` and `angle` count from our deck, and `at` is where it is in space. */
export const readBosses = (next) => Array.from({ length: next() }, () => ({ id: next(), kind: KINDS[next()], isTimed: next() === 1, isAwake: next() === 1, x: next(), y: next(), vx: next(), vy: next(), angle: next(), hull: next(), at: { x: next(), y: next() }, woe: readWoe(next) }));

/** Marks for the map: red for those that are after us, and pale for those that wait. */
export const bossMarks = ({ bosses }) => bosses.filter(({ hull }) => hull > 0).map(({ at, kind, isTimed, isAwake }) => ({ ...at, name: NAMES[kind], color: isAwake ? "#ff4258" : "#eadccb", size: isTimed ? 9 : 7, isUrgent: isTimed }));

/** How far around its middle each burns. */
const BURNS = { raider: 13, sentinel: 15, nest: 9, maw: 12, leviathan: 11 };

export function bosses(main, view, { halo, jag }) {
  const { c } = view, drawWoe = woes(c, { jag });
  /** For each of them, where its head was, from the middle of our ship, with the newest first, and when it was last alive. */
  const shown = new Map();

  function drawBoss({ id, kind, x, y, angle, hull, woe }, now) {
    const foe = FOES[kind], state = shown.get(id) ?? { trail: [], aliveAt: now };
    shown.set(id, state);
    if (hull > 0) state.aliveAt = now;
    // What is lost burns out.
    const gone = Math.max(0, 1 - Math.max(0, now - state.aliveAt - 1000) / 1800);
    const part = (one, px, py, way, size = 1, alpha = 1) => {
      const picture = pictureOf(one), unit = foe.scale / size;
      if (!picture.naturalWidth) return;
      c.save();
      c.translate(px, py);
      c.rotate(way);
      c.globalAlpha = alpha * gone;
      c.imageSmoothingQuality = "high";
      c.drawImage(picture, -one[1] / unit, -one[2] / unit, picture.naturalWidth / unit, picture.naturalHeight / unit);
      c.restore();
    };
    if (kind === "nest") {
      const left = Math.max(hull > 0 ? 1 : 0, Math.ceil(hull * TICKS));
      for (let i = 0; i < left; i++) {
        // They swarm around the middle, each on a way of its own, and look at us.
        const way = i * 2.4 + Math.sin(now / 900 + i * 1.7) * 0.3, far = i ? 3.6 * Math.sqrt(i) + Math.sin(now / 600 + i * 2.1) * 0.9 : 0;
        part(foe.parts.all, x + Math.cos(way) * far, y + Math.sin(way) * far, angle + Math.sin(now / 340 + i * 3) * 0.25);
      }
    } else if (kind === "leviathan") drawLeviathan(x, y, angle, foe, part, state);
    else part(foe.parts.all, x, y, angle);
    if (hull > 0) drawWoe(woe, x, y, BURNS[kind], id, now);
    if (!foe.heat || !(hull > 0)) return;
    // The warm spot, where a shell does the most
    const [hx, hy, reach] = foe.heat;
    halo(x + hx * Math.cos(angle) - hy * Math.sin(angle), y + hx * Math.sin(angle) + hy * Math.cos(angle), reach * 2.6, "#ff6a2c", 0.3 + 0.08 * Math.sin(now / 420));
    c.globalAlpha = 1;
  }

  /** Its head is where it is, and the rest of it follows on the way that the head took. */
  function drawLeviathan(x, y, angle, foe, part, { trail }) {
    // It swims along with us, so what counts is its way around our ship.
    const here = [x - WIDE / 2, y - DEEP / 2];
    if (!trail.length) for (let far = 0; far <= 160; far += 2) trail.push([here[0] - Math.cos(angle) * far, here[1] - Math.sin(angle) * far]);
    while (Math.hypot(here[0] - trail[0][0], here[1] - trail[0][1]) >= 2) {
      const far = Math.hypot(here[0] - trail[0][0], here[1] - trail[0][1]);
      trail.unshift([trail[0][0] + ((here[0] - trail[0][0]) * 2) / far, trail[0][1] + ((here[1] - trail[0][1]) * 2) / far]);
      if (trail.length > 100) trail.pop();
    }
    const first = Math.hypot(here[0] - trail[0][0], here[1] - trail[0][1]);
    const at = (behind) => {
      if (behind <= first) return first ? here.map((one, i) => one + ((trail[0][i] - one) * behind) / first) : here;
      const n = Math.min(trail.length - 2, Math.floor((behind - first) / 2)), rest = (behind - first) / 2 - n;
      return trail[n].map((one, i) => one + (trail[n + 1][i] - one) * rest);
    };
    for (const [name, behind, size] of SPINE) {
      const [px, py] = at(behind), [ax, ay] = at(Math.max(0, behind - 6)), [bx, by] = at(behind + 6);
      part(foe.parts[name], px + WIDE / 2, py + DEEP / 2, behind ? Math.atan2(ay - by, ax - bx) : angle, size);
    }
  }

  // ---- At the top of the screen ----

  // Nobody real is in them, and it says so.
  const bars = [0, 1].map(() => {
    const name = el("span", {}), left = el("i", {}), box = el("section", { class: "threat gone" }, el("p", { role: "status" }, el("b", {}, name), el("small", {}, "NPC")), el("div", { ariaHidden: "true" }, left));
    main.querySelector(".top").append(box);
    return { name, left, box };
  });
  /** Those that are after us. When there are more than two, the ones that came at their time go first. */
  function update({ bosses, over }) {
    for (const id of shown.keys()) if (!bosses.some((one) => one.id === id)) shown.delete(id);
    const here = over ? [] : bosses.filter(({ isAwake, hull }) => isAwake && hull > 0).sort((a, b) => b.isTimed - a.isTimed);
    bars.forEach(({ name, left, box }, i) => {
      const one = here[i];
      box.classList.toggle("gone", !one);
      if (!one) return;
      if (name.textContent !== NAMES[one.kind]) name.textContent = NAMES[one.kind];
      left.style.width = `${Math.min(100, one.hull * 100)}%`;
    });
  }

  /** An arrow at the edge of the screen for each that is after us and not on it, larger the nearer it is. */
  function drawEdges({ bosses }, now) {
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    for (const { x, y, hull, isAwake } of bosses) {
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

  return { drawBoss, update, drawEdges };
}
