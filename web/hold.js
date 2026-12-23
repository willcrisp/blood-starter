// The box that everyone runs around in. What moves and how is in `live/space.blood`. This file reads the keys and draws.

import { el } from "./kit.js";
import { COLORS } from "./lobby.js";

// The same as in live/space.blood.
const WIDE = 32, DEEP = 18, REACH = 0.9, CELL = 65_000, CELL_REACH = 0.7, ARM = 0.5;
/** At least so many pixels for one unit. On a phone the sheet is larger than the screen then, and the camera goes along. */
const LEAST = 26;
/** How thick the walls are, and how far someone gets with two steps, in units. */
const WALL = 0.5, STRIDE = 3.4;
const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
const GRABS = new Set(["Space", "KeyE"]);

export function hold(main, room) {
  const canvas = el("canvas", { tabIndex: 0, ariaLabel: "The box. Run with the arrow keys." });
  // Another hint after the first is done, and none after both.
  const isTouch = matchMedia("(pointer: coarse)").matches;
  const hints = isTouch ? ["Hold your finger where you want to go", "Hold a second finger to grab the cell"] : ["WASD, or hold the mouse where you want to go", "Hold Space to grab the cell"];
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
    scale = Math.max(Math.min((width - 32) / (WIDE + WALL * 2), (height - 32) / (DEEP + WALL * 2)), LEAST);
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
    const all = room.draw(now);
    me = all.find((one) => one.id === room.you) ?? null;
    const to = [place(width, WIDE, me?.x ?? WIDE / 2), place(height, DEEP, me?.y ?? DEEP / 2)];
    // The camera glides after us, and takes as long on every screen.
    const part = isPlaced ? 1 - Math.exp(-7 * seconds) : 1;
    left += (to[0] - left) * part;
    top += (to[1] - top) * part;
    isPlaced = Boolean(me);
    const cell = all.find((one) => one.id === CELL);
    const holds = (one) => one.grab && cell && Math.hypot(cell.x - one.x, cell.y - one.y) < REACH + CELL_REACH + ARM;
    if (me && hint.textContent === hints[0] && Math.hypot(me.vx, me.vy) > 3) hint.textContent = hints[1];
    if (me && holds(me)) hint.classList.add("gone");

    const ratio = devicePixelRatio;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.drawImage(sheet.canvas, left * ratio - sheet.room, top * ratio - sheet.room);
    c.setTransform(ratio * scale, 0, 0, ratio * scale, left * ratio, top * ratio);
    const known = new Map(room.people.map((one) => [one.id, one]));
    for (const id of gaits.keys()) if (!known.has(id)) gaits.delete(id);
    if (cell) drawCell(cell);
    for (const one of all) if (known.has(one.id) && holds(one)) drawArms(one, cell, known.get(one.id));
    for (const one of all) if (known.has(one.id)) drawRunner(one, known.get(one.id), seconds);
    for (const one of all) if (known.has(one.id)) drawName(one, known.get(one.id));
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

/** The box, once for each size: a black floor with faint lines, so that one sees how fast one goes, and red walls that throw a shadow on it. */
function drawSheet(scale) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d"), wall = WALL * scale, room = Math.ceil(wall + 16 * devicePixelRatio);
  const [wide, high] = [WIDE * scale, DEEP * scale];
  [canvas.width, canvas.height] = [Math.ceil(wide) + room * 2, Math.ceil(high) + room * 2];
  c.translate(room, room);
  // The same edge every time.
  let seed = 7;
  const dice = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 3 * devicePixelRatio;
  const cut = (out, fill, shadow) => {
    const step = 22 * devicePixelRatio;
    c.beginPath();
    for (let x = -out; x < wide + out; x += step) c.lineTo(x, -out + dice());
    for (let y = -out; y < high + out; y += step) c.lineTo(wide + out + dice(), y);
    for (let x = wide + out; x > -out; x -= step) c.lineTo(x, high + out + dice());
    for (let y = high + out; y > -out; y -= step) c.lineTo(-out + dice(), y);
    c.closePath();
    c.fillStyle = fill;
    c.shadowColor = "#000c";
    [c.shadowBlur, c.shadowOffsetY] = [shadow, shadow / 2];
    c.fill();
    c.shadowColor = "#0000";
  };
  const red = c.createLinearGradient(0, 0, wide, high);
  ["#d9431f", "#dc1f3a", "#7d0f3c", "#2a0616"].forEach((color, i) => red.addColorStop(i / 3, color));
  cut(wall, red, 10 * devicePixelRatio);
  const black = c.createRadialGradient(wide * 0.7, 0, 0, wide * 0.7, 0, wide * 0.8);
  black.addColorStop(0, "#1d1518");
  black.addColorStop(1, "#0c0b0b");
  c.fillStyle = black;
  c.fillRect(0, 0, wide, high);
  c.fillStyle = "#ffffff0b";
  for (let i = 2; i < WIDE; i += 2) c.fillRect(i * scale, 0, devicePixelRatio, high);
  for (let i = 2; i < DEEP; i += 2) c.fillRect(0, i * scale, wide, devicePixelRatio);
  // The shadows of the upper and the left wall, as the light comes from there.
  for (const [x, y] of [[0, 1], [1, 0]]) {
    const shadow = c.createLinearGradient(0, 0, x * scale * 0.5, y * scale * 0.9);
    shadow.addColorStop(0, "#000c");
    shadow.addColorStop(1, "#0000");
    c.fillStyle = shadow;
    c.fillRect(0, 0, wide, high);
  }
  return { canvas, room };
}
