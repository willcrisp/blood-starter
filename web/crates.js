// Crates, the three stations where they go, and the extinguishers with their foam. The rules are in `live/crates.blood` and `live/fire.blood`.

import { isStill, load, turn } from "./paint.js";
import { DEEP, DROPS, RACK, WIDE, isOpen, roomAt } from "./ship.js";

const CRATE_PICTURE = { picture: load("crate.webp"), wide: 2 }, CAN_PICTURE = { picture: load("extinguisher.webp"), wide: 2 };
/** Foam: how fast it flies, how long, how long it lies on the floor, in seconds, and how much of it there is at most. */
const FOAM = { speed: 17, flies: 0.33, lies: 6, most: 700, each: 0.011 };

/** What `put_crates` in Blood says: how many ever came on board, and how many were opened. */
export const readCrates = (next) => ({ made: next(), opened: next() });

export function cargo(view, { drawRing, drawSign }, { arriving }) {
  const { c } = view;

  /** Where a crate can go. While someone carries one, all of them call for it. */
  function drawStations(isWanted, now) {
    for (const { x, y, name, at } of DROPS) {
      c.fillStyle = "#050507a0";
      c.beginPath();
      c.arc(x, y, 1.3, 0, 7);
      c.fill();
      // Without a crate, one can still work at that of the guns.
      const isBench = name === "Guns" && !isWanted;
      drawSign(isBench ? "bench" : "crate", x, y, 1.4, isWanted ? "#fff" : isBench ? "#eadccb" : "#eadccb90");
      drawRing(x, y, 1.3, isWanted, isWanted || isBench);
      // Slowly, because only what is urgent blinks.
      if (isWanted) drawRing(x, y, 1.75 + (isStill() ? 0 : 0.2 * Math.sin(now / 300)), false);
      c.font = "1.3px Anton, sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = isWanted ? "#fff" : "#a9a49a";
      c.fillText(name.toUpperCase(), ...at);
    }
  }

  /** The free places in the rack. They call for whoever brings an extinguisher back. */
  function drawRack(cans, isWanted) {
    for (const { x, y } of RACK) {
      if (cans.some((one) => Math.hypot(one.x - x, one.y - y) < 1)) continue;
      c.fillStyle = "#050507a0";
      c.beginPath();
      c.arc(x, y, 0.85, 0, 7);
      c.fill();
      drawSign("spray", x, y, 1.05, isWanted ? "#fff" : "#eadccb60");
      drawRing(x, y, 0.85, isWanted, isWanted);
    }
  }

  /** A crate. When it has just come through the hatch, it still slides in. */
  function drawCrate(it, now) {
    const { picture, wide } = CRATE_PICTURE, { part, off } = roomAt(it) === 1 && it.isFree ? arriving(it, now) : { part: 1, off: 0 };
    if (!picture.naturalWidth) return;
    c.save();
    c.globalAlpha = part && 1;
    c.drawImage(picture, it.x - wide / 2, it.y + off - wide / 2, wide, wide);
    c.restore();
  }

  /** How far each extinguisher is swung to the front of who sprays with it, from 0 to 1, and which way. Only the picture is: in the rules it still hangs in their hands. */
  const swings = new Map();
  /** A fire extinguisher, with its hose to the right. A thin line around it shows how much foam is left, once some is gone or while someone has it. */
  function drawCan(it, holder, nozzleOf, seconds, now) {
    const picture = CAN_PICTURE.picture, wide = CAN_PICTURE.wide, nozzle = holder && nozzleOf(holder), swing = swings.get(it.id) ?? { part: 0, way: 0 };
    swings.set(it.id, swing);
    const isOut = nozzle?.it === it;
    if (isOut) swing.way = swing.part < 0.05 ? nozzle.way : turn(swing.way, nozzle.way, 1 - Math.exp(-20 * seconds));
    swing.part += ((isOut ? 1 : 0) - swing.part) * (1 - Math.exp(-16 * seconds));
    if (!holder) swing.part = 0;
    if (!picture.naturalWidth) return;
    let { x, y } = it, angle = holder ? Math.atan2(y - holder.y, x - holder.x) : y < 2.2 && x > 48 && x < 55.5 ? Math.PI / 2 : -0.6;
    if (holder) {
      x += (holder.x + Math.cos(swing.way) * 1.5 - x) * swing.part;
      y += (holder.y + Math.sin(swing.way) * 1.5 - y) * swing.part;
      angle = turn(angle, swing.way, swing.part);
    }
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.drawImage(picture, -wide / 2, -wide / 2, wide, wide);
    c.restore();
    if (!holder && it.breath >= 0.995) return;
    const line = (color, share) => {
      c.strokeStyle = color;
      c.lineWidth = 0.17;
      c.beginPath();
      c.arc(x, y, 0.98, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2);
      c.stroke();
    };
    line("#0b0c0fa0", 1);
    // Also an empty one shows that it is.
    line(it.breath < 0.25 ? "#ff4258" : "#eef4f8", Math.max(0.05, it.breath));
  }

  /** Foam in the air and on the floor. It is only there to be seen, so each page has its own: `{ x, y, vx, vy, age, size, isDown }`. */
  let foam = [];
  const owed = new Map();
  function moveFoam(people, nozzleOf, now, seconds) {
    for (const one of people) {
      const nozzle = nozzleOf(one);
      if (!nozzle?.isFull) {
        owed.delete(one.id);
        continue;
      }
      let due = (owed.get(one.id) ?? 0) + seconds;
      for (; due > FOAM.each; due -= FOAM.each) {
        const way = nozzle.way + (Math.random() + Math.random() - 1) * 0.42, fast = FOAM.speed * (0.55 + Math.random() * 0.5), sin = Math.sin(nozzle.way), cos = Math.cos(nozzle.way), start = { x: one.x + cos * 2.1, y: one.y + sin * 2.1 };
        if (isOpen(one, start)) foam.push({ ...start, vx: Math.cos(way) * fast + one.vx * 0.5, vy: Math.sin(way) * fast + one.vy * 0.5, age: Math.random() * 0.04, size: 0.3 + Math.random() * 0.35, isDown: false });
      }
      owed.set(one.id, due);
    }
    for (const one of foam) {
      one.age += seconds;
      if (one.isDown) continue;
      const slow = Math.exp(-2.2 * seconds), to = { x: one.x + one.vx * seconds, y: one.y + one.vy * seconds };
      const isStopped = !isOpen(one, to) || to.x < 0.3 || to.x > WIDE - 0.3 || to.y < 0.3 || to.y > DEEP - 0.3;
      if (!isStopped) Object.assign(one, to, { vx: one.vx * slow, vy: one.vy * slow });
      if (isStopped || one.age > FOAM.flies) Object.assign(one, { isDown: true, age: 0 });
    }
    foam = foam.filter((one) => !one.isDown || one.age < FOAM.lies).slice(-FOAM.most);
  }
  /** What lies there is a soft white patch, that shrinks and is gone after a while. */
  function drawFloorFoam() {
    for (const [color, more, up] of [["#8fa3b4", 0.1, 0.07], ["#e6edf2", 0, 0]]) {
      c.fillStyle = color;
      for (const { x, y, size, age, isDown } of foam) {
        if (!isDown) continue;
        const left = 1 - age / FOAM.lies;
        c.globalAlpha = 0.8 * Math.min(1, left * 2.5);
        c.beginPath();
        c.arc(x, y + up, (size + more) * (0.45 + 0.55 * left), 0, 7);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }
  function drawFlyingFoam() {
    c.fillStyle = "#f4f8fa";
    for (const { x, y, size, age, isDown } of foam) {
      if (isDown) continue;
      const part = Math.min(1, age / FOAM.flies);
      c.globalAlpha = 0.85 - part * 0.35;
      c.beginPath();
      c.arc(x, y, 0.1 + size * (0.25 + part), 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  return { drawStations, drawRack, drawCrate, drawCan, moveFoam, drawFloorFoam, drawFlyingFoam };
}
