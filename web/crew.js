// The crew: small mechs, seen from above, with their names. How they move is in `live/space.blood`.

import { COLORS } from "./lobby.js";
import { load, shrink, turn } from "./paint.js";
import { step } from "./sound.js";

/** How wide someone is from the middle, `REACH` in live/space.blood. */
export const REACH = 0.9;
/** They look to the right: `art/mech` makes them. For each color there is a sheet of bodies and one of legs, with 8 pictures in a row, each `cell` pixels wide. So many pixels are a unit, which makes the
 * shoulders as wide as the disc that bumps into things. `stride` is how far one gets with two steps, in units. For each move: the first picture, and how many there are. */
const MECH = {
  cell: 320, scale: 92, stride: 2.5,
  body: { idle: [0, 1], run: [1, 12], carry: [13, 12], hold: [25, 1], work: [26, 12], down: [38, 1] },
  legs: { idle: [0, 1], run: [1, 12], work: [13, 1], down: [14, 1] },
};
/** How far one hears someone else's steps. */
const HEARS = 16;

export function crew(view, { play, from }) {
  const { c } = view;
  /** For each person, which way their legs and their body are turned, and how far they ran, so that their feet go with the floor. */
  const gaits = new Map();
  /** The sheets, `[legs, body]`, of the colors that were needed so far, and the same as large as they are drawn now. */
  const mechs = new Map(), small = new Map();

  /** The legs and the body of a color, as large as they are drawn now, or null until they have come. */
  function mechOf(color) {
    if (!mechs.has(color)) mechs.set(color, ["legs", "body"].map((part) => load(`mech-${part}-${color}.webp`)));
    const pictures = mechs.get(color), size = view.scale > view.wide * 1.5 ? view.base : view.wide * 1.2, key = `${color} ${size}`;
    if (!pictures.every((one) => one.complete && one.naturalWidth)) return null;
    if (!small.has(key)) small.set(key, pictures.map((one) => shrink(one, Math.min(1, (size * devicePixelRatio) / MECH.scale))));
    return small.get(key);
  }

  /** One foot is heard and the other isn't, because with both, their small quick legs would rattle. The first step comes at once. `far` is how far they ran since the last frame. */
  function listenToSteps(gait, { id, x, y }, far, isHeavy) {
    if (!far) return (gait.sinceStep = MECH.stride);
    gait.sinceStep += far;
    const now = performance.now();
    if (gait.sinceStep < MECH.stride || now - gait.stepAt < 150) return;
    gait.sinceStep = 0;
    gait.stepAt = now;
    const [loud, side] = from({ x, y }, HEARS);
    play(step, id === view.you ? 0.8 : loud, side, isHeavy);
  }

  /** Someone from above. The legs go where they run, as fast as the floor goes by, and the body looks at what they do (`does`, at the place `to`). */
  function drawRunner({ id, x, y, vx, vy, breath }, { color, here }, seconds, does, to, sees = 1) {
    const speed = Math.hypot(vx, vy), isRunning = speed > 0.5, part = 1 - Math.exp(-14 * seconds);
    const gait = gaits.get(id) ?? { legs: Math.PI / 2, body: Math.PI / 2, far: 0, worked: 0, sinceStep: 0, stepAt: 0 };
    gaits.set(id, gait);
    const way = isRunning ? Math.atan2(vy, vx) : gait.body, look = to ? Math.atan2(to.y - y, to.x - x) : way;
    // Who pulls something runs backwards.
    const isBack = isRunning && Math.cos(way - look) < -0.2;
    if (breath >= 0) {
      gait.body = turn(gait.body, look, part);
      gait.legs = turn(gait.legs, isBack ? way + Math.PI : way, part);
      gait.far += speed * seconds * (isBack ? -1 : 1);
      gait.worked += seconds;
    }
    if (breath >= 0) listenToSteps(gait, { id, x, y }, isRunning ? speed * seconds : 0, does === "carry");
    const round = gait.far / MECH.stride, move = breath < 0 ? "down" : does === "carry" && !isRunning ? "hold" : does ?? (isRunning ? "run" : "idle");
    const pose = { legs: breath < 0 ? "down" : isRunning ? "run" : does ? "work" : "idle", body: move };
    c.globalAlpha = (here ? 1 : 0.35) * sees;
    c.fillStyle = "#0006";
    c.beginPath();
    c.arc(x + 0.08, y + 0.15, REACH, 0, 7);
    c.fill();
    const sheets = mechOf(color);
    if (sheets) ["legs", "body"].forEach((layer, i) => {
      const [first, count] = MECH[layer][pose[layer]], turned = layer === "body" && move === "work" ? gait.worked : round;
      const at = first + Math.floor((turned - Math.floor(turned)) * count), cell = sheets[i].width / 8, wide = MECH.cell / MECH.scale;
      c.save();
      c.translate(x, y);
      c.rotate(gait[layer]);
      c.drawImage(sheets[i], (at % 8) * cell, Math.floor(at / 8) * cell, cell, cell, -wide / 2, -wide / 2, wide, wide);
      c.restore();
    });
    else {
      c.fillStyle = COLORS[color];
      c.beginPath();
      c.arc(x, y, REACH, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    if (breath >= 0.99) return;
    // What is left of their breath, or how soon they come to
    c.lineWidth = 0.2;
    c.strokeStyle = breath < 0 ? "#ff4258" : "#f2f2f2";
    c.beginPath();
    c.arc(x, y, REACH + 0.25, -Math.PI / 2, -Math.PI / 2 + (breath < 0 ? 1 + breath : breath) * Math.PI * 2);
    c.stroke();
  }

  function drawName({ x, y }, { name, here }, sees = 1) {
    const size = Math.max(12 / view.scale, 0.42);
    c.font = `600 ${size}px "IBM Plex Mono", monospace`;
    c.textAlign = "center";
    c.textBaseline = "top";
    c.globalAlpha = (here ? 1 : 0.5) * sees;
    c.lineWidth = size * 0.35;
    c.lineJoin = "round";
    c.strokeStyle = "#0b0a0a";
    c.strokeText(name, x, y + REACH + 0.25);
    c.fillStyle = "#f2f2f2";
    c.fillText(name, x, y + REACH + 0.25);
    c.globalAlpha = 1;
  }

  return {
    drawRunner, drawName,
    /** Which way someone's body is turned. */
    wayOf: ({ id }) => gaits.get(id)?.body ?? Math.PI / 2,
    /** Call it when the size of the screen has changed. */
    resize: () => small.clear(),
    /** Forgets who is gone. */
    forget(isHere) {
      for (const id of gaits.keys()) if (!isHere(id)) gaits.delete(id);
    },
  };
}
