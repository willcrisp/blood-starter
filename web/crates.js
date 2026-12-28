// Crates, the three stations where they go, and the extinguishers with their foam. The rules are in `live/crates.blood` and `live/fire.blood`.

import { isStill, load, turn } from "./paint.js";
import { DEEP, DROPS, RACK, WIDE, isOpen, roomAt } from "./ship.js";

const CRATE_PICTURE = { picture: load("crate.webp"), wide: 2 }, CAN_PICTURE = { picture: load("extinguisher.webp"), wide: 2 };
/** Foam: how fast it flies, how long, how long it lies on the floor, in seconds, and how much of it there is at most. What it gets to in `live/fire.blood` goes by how far and wide it flies here, so change both. */
const FOAM = { speed: 17, flies: 0.33, lies: 6, most: 700, each: 0.011 };

/** Where extinguishers fill up: the middle of the rack. */
export const REFILL = RACK[1];
/** Whether one that nobody holds fills up now. */
export const isFilling = (can) => can.isFree !== false && can.breath < 1 && RACK.some(({ x, y }) => Math.hypot(can.x - x, can.y - y) < 0.5);

/** The same as `THROWN` and `FLIGHT` in live/crates.blood, and `THROWING` in live/fit.blood. */
const FLIGHT = { speed: 21, moments: 11 }, THROWING = 13;
/** Where a crate comes down that someone throws one way, as far as nothing is in between. */
export function landing({ x, y, vx, vy }, way, { steps }) {
  const seconds = FLIGHT.moments * 0.05, fast = FLIGHT.speed * (1 + 0.25 * steps[THROWING]), dx = (vx / 2 + Math.cos(way) * fast) * seconds, dy = (vy / 2 + Math.sin(way) * fast) * seconds;
  let part = 1;
  while (part > 0.1 && !isOpen({ x, y }, { x: x + dx * part, y: y + dy * part })) part -= 0.1;
  const inside = (at, size) => Math.max(0.8, Math.min(size - 0.8, at));
  return { x: inside(x + dx * part, WIDE), y: inside(y + dy * part, DEEP) };
}

/** What `put_crates` in Blood says: how many ever came on board, and how many were opened. */
export const readCrates = (next) => ({ made: next(), opened: next() });

export function cargo(view, { drawRing, drawSign }, { arriving }) {
  const { c } = view;

  /** Where a crate can go. While someone carries one, all of them call for it (`hasCrate`). */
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

  /** How each crate is drawn: `{ x, y }` is how far from where it is, `size`, `turn`, how high it is, from 0 to 1, and when it began to fly. */
  const looks = new Map();
  /** Moves one onto the shoulder of whoever has it, up into the air, or down again. Call it once in a frame, before it is drawn. */
  function moveCrate(it, holder, wayOf, now, seconds) {
    const look = looks.get(it.id) ?? { x: 0, y: 0, size: 1, turn: 0, up: 0, flyAt: 0, atX: it.x, atY: it.y }, part = 1 - Math.exp(-16 * seconds), way = holder && wayOf(holder);
    looks.set(it.id, look);
    // In the rules, it is with them at once. Here it takes a moment.
    const jumpX = look.atX - it.x, jumpY = look.atY - it.y;
    if (Boolean(holder) !== look.isUp && Math.hypot(jumpX, jumpY) < 4) [look.x, look.y] = [look.x + jumpX, look.y + jumpY];
    [look.atX, look.atY, look.isUp] = [it.x, it.y, Boolean(holder)];
    if (!it.load) look.flyAt = 0;
    else look.flyAt ||= now - (FLIGHT.moments - it.load) * 50;
    const flown = look.flyAt ? Math.min(1, (now - look.flyAt) / (FLIGHT.moments * 50)) : 0;
    // On the right shoulder, a little to the back
    const to = holder ? { x: Math.cos(way + 1.9) * 0.62, y: Math.sin(way + 1.9) * 0.62 } : { x: 0, y: 0 };
    look.x += (to.x - look.x) * part;
    look.y += (to.y - look.y) * part;
    look.up += ((holder ? 0.55 : look.flyAt ? 0.55 + 0.45 * Math.sin(Math.PI * flown) : 0) - look.up) * part;
    if (holder) look.turn = turn(look.turn, way, part);
    else if (look.flyAt) look.turn += seconds * (isStill() ? 0 : 5);
    // On the floor it comes to lie along the ship again, to whichever side is nearest.
    else look.turn = turn(look.turn, Math.round(look.turn / (Math.PI / 2)) * (Math.PI / 2), part);
  }
  /** The free places in the rack. They call for whoever brings an extinguisher back, and with a word if it isn't full (`canFill`). */
  function drawRack(cans, isWanted, canFill, now) {
    for (const { x, y } of RACK) {
      if (cans.some((one) => Math.hypot(one.x - x, one.y - y) < 1)) continue;
      c.fillStyle = "#050507a0";
      c.beginPath();
      c.arc(x, y, 0.85, 0, 7);
      c.fill();
      drawSign("spray", x, y, 1.05, isWanted ? "#fff" : "#eadccb60");
      drawRing(x, y, 0.85, isWanted, isWanted);
      if (canFill) drawRing(x, y, 1.15 + (isStill() ? 0 : 0.15 * Math.sin(now / 300)), false);
    }
    if (!canFill) return;
    c.font = "1.3px Anton, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#fff";
    c.fillText("REFILL", REFILL.x, REFILL.y + 2.3);
  }

  /** A crate. When it has just come through the hatch, it still slides in. */
  function drawCrate(it, now) {
    const { picture, wide } = CRATE_PICTURE, { part, off } = roomAt(it) === 1 && it.isFree ? arriving(it, now) : { part: 1, off: 0 }, look = looks.get(it.id) ?? { x: 0, y: 0, turn: 0, up: 0 };
    if (!picture.naturalWidth) return;
    const x = it.x + look.x, y = it.y + look.y + off, size = wide * (1 + 0.32 * Math.max(0, look.up - 0.55) * 2 - 0.12 * Math.min(1, look.up / 0.55));
    c.save();
    c.globalAlpha = part && 1;
    // Its shadow falls further away the higher it is.
    if (look.up > 0.03) {
      c.fillStyle = "#04040a70";
      c.translate(x + look.up * 0.5, y + look.up * 0.9);
      c.rotate(look.turn);
      c.fillRect(-size * 0.42, -size * 0.42, size * 0.84, size * 0.84);
      c.rotate(-look.turn);
      c.translate(-look.up * 0.5, -look.up * 0.9);
    } else c.translate(x, y);
    c.rotate(look.turn);
    c.drawImage(picture, -size / 2, -size / 2, size, size);
    c.restore();
  }

  /** Where the crate on our shoulder would come down: a few dots, and a ring there. */
  function drawAim(from, to) {
    const far = Math.hypot(to.x - from.x, to.y - from.y);
    if (far < 2) return;
    c.fillStyle = "#eadccb";
    for (let at = 2; at < far - 1; at += 1.1) {
      c.globalAlpha = 0.25 + 0.45 * (at / far);
      c.beginPath();
      c.arc(from.x + ((to.x - from.x) * at) / far, from.y + ((to.y - from.y) * at) / far, 0.13, 0, 7);
      c.fill();
    }
    c.globalAlpha = 0.7;
    c.lineWidth = 0.14;
    c.strokeStyle = "#eadccb";
    c.beginPath();
    c.arc(to.x, to.y, 0.8, 0, 7);
    c.stroke();
    c.globalAlpha = 1;
  }

  /** How far each extinguisher is swung to the front of who points it somewhere, from 0 to 1, which way, and how far that is from where it really is. Only the picture is: in the rules it still hangs in their hands. */
  const swings = new Map();
  /** A fire extinguisher, with its hose to the right. A thin line around it shows how much foam is left, once some is gone or while someone has it. */
  function drawCan(it, holder, aimOf, seconds, now) {
    const picture = CAN_PICTURE.picture, wide = CAN_PICTURE.wide, aim = holder && aimOf(holder), swing = swings.get(it.id) ?? { part: 0, way: 0, x: 0, y: 0 };
    swings.set(it.id, swing);
    const isOut = aim?.it === it;
    if (isOut) swing.way = swing.part < 0.05 ? aim.way : turn(swing.way, aim.way, 1 - Math.exp(-20 * seconds));
    swing.part += ((isOut ? 1 : 0) - swing.part) * (1 - Math.exp(-16 * seconds));
    if (!picture.naturalWidth) return;
    let { x, y } = it, angle = holder ? Math.atan2(y - holder.y, x - holder.x) : y < 2.2 && x > 48 && x < 55.5 ? Math.PI / 2 : -0.6;
    // Let go, it glides from there to where it lies.
    if (holder) [swing.x, swing.y] = [holder.x + Math.cos(swing.way) * 1.5 - x, holder.y + Math.sin(swing.way) * 1.5 - y];
    x += swing.x * swing.part;
    y += swing.y * swing.part;
    angle = turn(angle, swing.way, swing.part);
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

  return { drawStations, drawRack, moveCrate, drawCrate, drawAim, drawCan, moveFoam, drawFloorFoam, drawFlyingFoam };
}
