// The ship, and everyone in it. What moves and how is in `live/space.blood`. This file reads the keys and draws.

import { el } from "./kit.js";
import { COLORS } from "./lobby.js";

// The same as in live/space.blood.
const WIDE = 32, DEEP = 18, REACH = 0.9, BOW = 6, CELL = 65_000, CELL_REACH = 0.7, ARM = 0.5, SHIP = 64_000;
const WALLS = [[0, 6, 9, 0.5], [13, 6, 9, 0.5], [0, 11.5, 9, 0.5], [13, 11.5, 9, 0.5], [21.5, 0, 0.5, 7], [21.5, 11, 0.5, 7]];
const SEAT = { x: 28.5, y: 9 }, SEAT_REACH = 2.6, SEATED = 0.4;
const SOCKETS = [{ x: 3.5, y: 3, name: "Gun", at: [17, 3] }, { x: 3.5, y: 15, name: "Air", at: [17, 15] }, { x: 25, y: 13.5, name: "Helm", at: [25.4, 4.6] }];
/** At least so many pixels for one unit. On a phone the sheet is larger than the screen then, and the camera goes along. */
const LEAST = 26;
/** How thick the walls are, and how far someone gets with two steps, in units. */
const WALL = 0.5, STRIDE = 3.4;
const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
const GRABS = new Set(["Space", "KeyE"]);

export function hold(main, room) {
  const canvas = el("canvas", { tabIndex: 0, ariaLabel: "The ship. Run with the arrow keys." });
  // One at a time, until each was done once.
  const isTouch = matchMedia("(pointer: coarse)").matches;
  const hints = isTouch ? ["Hold your finger where you want to go", "Hold a second finger to grab a power cell", "Hold a second finger at the wheel to steer"] : ["WASD, or hold the mouse where you want to go", "Hold Space to grab a power cell", "Hold Space at the wheel to steer"];
  const toDo = new Set(hints);
  const hint = el("p", { class: "hint" }, hints[0]);
  main.append(canvas, el("button", { class: "leave", title: "Takes everyone back to the lobby", onclick: () => room.back() }, "Lobby"), hint);
  canvas.focus({ preventScroll: true });
  const c = canvas.getContext("2d");

  // ---- Pushing ----

  const held = new Set(), grabs = new Set();
  let steerer = null, aim = null, me = null;
  function push() {
    let x = 0, y = 0;
    for (const code of held) {
      x += KEYS[code][0];
      y += KEYS[code][1];
    }
    if (!held.size && aim && me) {
      // Towards the finger, and slower when it is near, so that we come to rest there.
      const [a, b] = [(aim[0] - left) / scale - me.x, (aim[1] - top) / scale - me.y], far = Math.hypot(a, b);
      if (far > 0.25) [x, y] = [a, b].map((to) => (to / far) * Math.min(1, far / 2.5));
    }
    room.push(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)), grabs.size > 0);
  }
  const listeners = new AbortController(), listen = (target, type, listener) => target.addEventListener(type, listener, { signal: listeners.signal });
  listen(window, "keydown", (event) => {
    const keys = event.code in KEYS ? held : GRABS.has(event.code) ? grabs : null;
    if (!keys || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    keys.add(event.code);
  });
  listen(window, "keyup", (event) => {
    held.delete(event.code);
    grabs.delete(event.code);
  });
  // Keys that go up while another window has them are never heard of.
  listen(window, "blur", () => {
    held.clear();
    grabs.clear();
    steerer = aim = null;
  });
  const point = (event) => (aim = [event.offsetX, event.offsetY]);
  listen(canvas, "pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    // The first finger steers, and any other one grabs.
    if (steerer !== null && steerer !== event.pointerId) return grabs.add(event.pointerId);
    steerer = event.pointerId;
    point(event);
  });
  listen(canvas, "pointermove", (event) => event.pointerId === steerer && point(event));
  for (const type of ["pointerup", "pointercancel"]) listen(canvas, type, (event) => {
    grabs.delete(event.pointerId);
    if (event.pointerId === steerer) steerer = aim = null;
  });

  // ---- Drawing ----

  /** For each person, which way they face and how far they ran, so that their feet go with the floor. */
  const gaits = new Map();
  let width = 0, height = 0, scale = 1, left = 0, top = 0, last = 0, frame = 0, isPlaced = false, isResized = true, sheet;
  const sizes = new ResizeObserver(() => (isResized = true));
  sizes.observe(main);
  // Only just before a frame is drawn, because a canvas is empty after it gets a new size.
  function resize() {
    isResized = false;
    [width, height] = [main.clientWidth, main.clientHeight];
    [canvas.width, canvas.height] = [width, height].map((pixels) => Math.round(pixels * devicePixelRatio));
    scale = Math.max(Math.min((width - 90) / (WIDE + WALL * 2), (height - 90) / (DEEP + WALL * 2)), LEAST);
    sheet = drawSheet(scale * devicePixelRatio);
    isPlaced = false;
  }

  /** Where the floor begins on the screen: in the middle if it fits, and else so that we are in the middle, but not further than its edge. */
  const place = (size, long, at) => ((long + WALL * 2) * scale + 32 <= size ? (size - long * scale) / 2 : Math.min(16 + WALL * scale, Math.max(size - (long + WALL) * scale - 16, size / 2 - at * scale)));

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (isResized) resize();
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    push();
    const all = room.draw(now), near = (one, to, far) => Math.hypot(one.x - to.x, one.y - to.y) < far;
    me = all.find((one) => one.id === room.you) ?? null;
    const to = [place(width, WIDE, me?.x ?? WIDE / 2), place(height, DEEP, me?.y ?? DEEP / 2)];
    // The camera glides after us, and takes as long on every screen.
    const part = isPlaced ? 1 - Math.exp(-7 * seconds) : 1;
    left += (to[0] - left) * part;
    top += (to[1] - top) * part;
    isPlaced = Boolean(me);
    const cells = all.filter((one) => one.id >= CELL), ship = all.find((one) => one.id === SHIP);
    const powered = SOCKETS.map((socket) => cells.some((cell) => near(cell, socket, SEATED)));
    // As in `pilot` in space.blood.
    const pilot = powered[2] ? all.find((one) => one.id < SHIP && one.grab && near(one, SEAT, SEAT_REACH)) : null;
    const heldBy = (one) => (one.grab && one !== pilot ? cells.filter((cell) => near(one, cell, REACH + CELL_REACH + ARM)) : []);
    if (me) {
      if (Math.hypot(me.vx, me.vy) > 3) toDo.delete(hints[0]);
      if (heldBy(me).length) toDo.delete(hints[1]);
      if (me === pilot) toDo.delete(hints[2]);
      const [next] = toDo;
      if (next && next !== hint.textContent) hint.textContent = next;
      hint.classList.toggle("gone", !next);
    }

    const ratio = devicePixelRatio;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    if (ship) drawSky(ship);
    if (ship) drawFlames(ship, now, ratio);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(sheet.canvas, left * ratio - sheet.room, top * ratio - sheet.room);
    c.setTransform(ratio * scale, 0, 0, ratio * scale, left * ratio, top * ratio);
    const known = new Map(room.people.map((one) => [one.id, one]));
    for (const id of gaits.keys()) if (!known.has(id)) gaits.delete(id);
    SOCKETS.forEach((socket, i) => drawSocket(socket, powered[i]));
    drawWheel(powered[2], ship, Boolean(pilot));
    for (const cell of cells) drawCell(cell);
    for (const one of all) if (known.has(one.id)) for (const cell of heldBy(one)) drawArms(one, cell, known.get(one.id));
    if (pilot && known.has(pilot.id)) drawArms(pilot, { x: SEAT.x + 1.5, y: SEAT.y }, known.get(pilot.id));
    for (const one of all) if (known.has(one.id)) drawRunner(one, known.get(one.id), seconds);
    for (const one of all) if (known.has(one.id)) drawName(one, known.get(one.id));
  }

  /** Stars go by as the ship flies, the near ones faster. */
  function drawSky(ship) {
    const ratio = devicePixelRatio, w = canvas.width, h = canvas.height, unit = scale * ratio;
    c.setTransform(1, 0, 0, 1, 0, 0);
    const wrap = (x, long) => ((x % long) + long) % long;
    for (const { x, y, depth } of STARS) {
      const size = depth * 2.4 * ratio, dx = ship.vx * depth * unit * 0.03, dy = ship.vy * depth * unit * 0.03;
      const sx = wrap(x * w - ship.x * depth * unit, w), sy = wrap(y * h - ship.y * depth * unit, h);
      c.strokeStyle = depth > 0.45 ? "#eadccb" : "#8a5a5e";
      c.lineWidth = size;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(sx + dx + 0.01, sy + dy);
      c.stroke();
    }
  }

  /** The engines blow the other way than the ship is pushed. */
  function drawFlames({ px, py }, now, ratio) {
    c.setTransform(ratio * scale, 0, 0, ratio * scale, left * ratio, top * ratio);
    const flame = (x, y, dx, dy, power) => {
      if (power < 0.05) return;
      const long = (1.6 + 0.25 * Math.sin(now / 23 + x + y)) * power, [fx, fy] = [x + dx * (WALL + long), y + dy * (WALL + long)];
      const fire = c.createLinearGradient(x, y, fx, fy);
      ["#eadccb", "#d9431f", "#dc1f3a00"].forEach((color, i) => fire.addColorStop(0.25 + i * 0.37, color));
      c.fillStyle = fire;
      c.beginPath();
      c.moveTo(x - dy * 0.8, y - dx * 0.8);
      c.lineTo(fx, fy);
      c.lineTo(x + dy * 0.8, y + dx * 0.8);
      c.fill();
    };
    for (const y of [4, 14]) flame(0, y, -1, 0, px);
    for (const y of [7.5, 10.5]) flame(WIDE, y, 1, 0, -px);
    for (const x of [5, 18]) {
      flame(x, DEEP, 0, 1, -py);
      flame(x, 0, 0, -1, py);
    }
  }

  /** A socket for a cell. It lights up, and the name of its room with it, when a cell sits in it. */
  function drawSocket({ x, y, name, at }, isOn) {
    c.lineWidth = 0.14;
    c.strokeStyle = isOn ? "#ff4258" : "#5a4a4c";
    c.setLineDash(isOn ? [] : [0.35, 0.3]);
    c.beginPath();
    c.arc(x, y, CELL_REACH + 0.3, 0, 7);
    c.stroke();
    c.setLineDash([]);
    c.font = `${1.6}px Anton, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = isOn ? "#dc1f3a" : "#3a2c2f";
    c.fillText(name.toUpperCase(), ...at);
  }

  /** The wheel in the bow, which leans where the ship is pushed. */
  function drawWheel(isOn, ship, isHeld) {
    const x = SEAT.x + 1.7 + (ship?.px ?? 0) * 0.2, y = SEAT.y + (ship?.py ?? 0) * 0.35;
    c.lineWidth = 0.28;
    c.strokeStyle = isOn ? "#eadccb" : "#5a4a4c";
    c.beginPath();
    c.arc(x, y, 0.75, 0, 7);
    c.stroke();
    if (!isOn || isHeld) return;
    // Where to stand
    c.lineWidth = 0.08;
    c.strokeStyle = "#ff425880";
    c.beginPath();
    c.arc(SEAT.x, SEAT.y, REACH, 0, 7);
    c.stroke();
  }

  /** Someone from above: two feet that step as fast as the floor goes by, and a disc of paper over them that catches the light. */
  function drawRunner({ id, x, y, vx, vy }, { color, here }, seconds) {
    c.globalAlpha = here ? 1 : 0.35;
    const speed = Math.hypot(vx, vy), gait = gaits.get(id) ?? { angle: Math.PI / 2, far: 0 };
    gaits.set(id, gait);
    gait.far += speed * seconds;
    if (speed > 0.5) {
      // The short way round.
      const turn = Math.atan2(vy, vx) - gait.angle;
      gait.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-14 * seconds));
    }
    const swing = Math.sin((gait.far / STRIDE) * Math.PI * 2) * Math.min(1, speed / 5) * 0.75;
    c.save();
    c.translate(x, y);
    c.rotate(gait.angle);
    c.fillStyle = "#f2f2f2";
    for (const side of [-1, 1]) {
      c.beginPath();
      c.ellipse(0.2 + side * swing, side * 0.42, 0.42, 0.24, 0, 0, 7);
      c.fill();
    }
    c.restore();
    const disc = (dx, dy, reach, fill) => {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(x + dx, y + dy, reach, 0, 7);
      c.fill();
    };
    disc(0, 0.2, REACH * 1.05, "#0005");
    disc(0, 0.1, REACH, "#000a");
    disc(0, 0, REACH, COLORS[color]);
    c.lineWidth = 0.05;
    c.strokeStyle = "#ffffff80";
    c.beginPath();
    c.arc(x, y, REACH - 0.03, Math.PI * 1.1, Math.PI * 1.9);
    c.stroke();
    c.globalAlpha = 1;
  }

  /** The power cell: a heavy black can that glows from inside. */
  function drawCell({ x, y }) {
    const glow = c.createRadialGradient(x, y, CELL_REACH * 0.5, x, y, CELL_REACH * 2.4);
    glow.addColorStop(0, "#d9431f90");
    glow.addColorStop(1, "#d9431f00");
    const disc = (reach, fill) => {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(x, y, reach, 0, 7);
      c.fill();
    };
    disc(CELL_REACH * 2.4, glow);
    disc(CELL_REACH, "#2a0616");
    disc(CELL_REACH * 0.8, "#d9431f");
    disc(CELL_REACH * 0.5, "#eadccb");
  }

  /** Two arms, from the shoulders to the sides of the cell. */
  function drawArms({ x, y }, cell, { color, here }) {
    const far = Math.hypot(cell.x - x, cell.y - y) || 1, nx = (cell.x - x) / far, ny = (cell.y - y) / far;
    c.globalAlpha = here ? 1 : 0.35;
    c.strokeStyle = COLORS[color];
    c.lineWidth = 0.3;
    c.lineCap = "round";
    for (const side of [-0.6, 0.6]) {
      c.beginPath();
      c.moveTo(x - ny * side, y + nx * side);
      c.lineTo(cell.x - ny * side - nx * 0.15, cell.y + nx * side - ny * 0.15);
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  function drawName({ x, y }, { name, here }) {
    const size = Math.max(12 / scale, 0.42);
    c.font = `600 ${size}px "IBM Plex Mono", monospace`;
    c.textAlign = "center";
    c.textBaseline = "top";
    c.globalAlpha = here ? 1 : 0.5;
    c.lineWidth = size * 0.35;
    c.lineJoin = "round";
    c.strokeStyle = "#0b0a0a";
    c.strokeText(name, x, y + REACH + 0.25);
    c.fillStyle = "#f2f2f2";
    c.fillText(name, x, y + REACH + 0.25);
    c.globalAlpha = 1;
  }

  frame = requestAnimationFrame(draw);
  return {
    stop() {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      listeners.abort();
    },
  };
}

/** Always the same stars, at places from 0 to 1. The deeper, the nearer they are. */
const STARS = (() => {
  let seed = 7;
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 130 }, () => ({ x: dice(), y: dice(), depth: 0.12 + dice() ** 3 * 0.6 }));
})();

/** The ship, once for each size: a black floor with faint lines, so that one sees how fast one goes, and red walls that throw a shadow on it. */
function drawSheet(scale) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d"), room = Math.ceil(WALL * scale + 16 * devicePixelRatio);
  [canvas.width, canvas.height] = [WIDE, DEEP].map((long) => Math.ceil(long * scale) + room * 2);
  c.translate(room, room);
  c.scale(scale, scale);
  const hull = new Path2D();
  for (const [x, y] of [[0, 0], [WIDE - BOW, 0], [WIDE, BOW], [WIDE, DEEP - BOW], [WIDE - BOW, DEEP], [0, DEEP]]) hull.lineTo(x, y);
  hull.closePath();
  const red = c.createLinearGradient(0, 0, WIDE, DEEP);
  ["#d9431f", "#dc1f3a", "#7d0f3c", "#4a0a26"].forEach((color, i) => red.addColorStop(i / 3, color));
  c.lineWidth = WALL * 2;
  c.strokeStyle = red;
  c.stroke(hull);
  const black = c.createRadialGradient(WIDE * 0.7, 0, 0, WIDE * 0.7, 0, WIDE * 0.8);
  black.addColorStop(0, "#1d1518");
  black.addColorStop(1, "#0c0b0b");
  c.fillStyle = black;
  c.fill(hull);
  c.save();
  c.clip(hull);
  c.fillStyle = "#ffffff0b";
  const line = devicePixelRatio / scale;
  for (let i = 2; i < WIDE; i += 2) c.fillRect(i, 0, line, DEEP);
  for (let i = 2; i < DEEP; i += 2) c.fillRect(0, i, WIDE, line);
  // Every wall throws a shadow down and to the right, as the light comes from above.
  const shade = (dy) => {
    [c.shadowColor, c.shadowBlur, c.shadowOffsetX, c.shadowOffsetY] = ["#000d", 0.5 * scale, 0.12 * scale, dy * scale];
  };
  shade(0.3);
  c.fillStyle = red;
  // Everything but the ship, of which only the shadow gets in.
  const outside = new Path2D();
  outside.rect(-9, -9, WIDE + 18, DEEP + 18);
  outside.addPath(hull);
  c.fill(outside, "evenodd");
  for (const wall of WALLS) c.fillRect(...wall);
  c.restore();
  return { canvas, room };
}
