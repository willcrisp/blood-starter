// The swarms of small ones, and the salvage that they sit around. What they do is in `live/swarm.blood`.

const load = (src) => Object.assign(new Image(), { src });
/** From straight above, with the front to the right: `art/npcs` makes them. So many pixels for a unit as large as they are here, and the pixel that they turn around.
 * They are as large as `SMALL_REACH` in live/swarm.blood, with their legs a bit further out. */
const TICK = { picture: load("foe-tick.webp"), fed: load("foe-tick-fed.webp"), scale: 64, origin: [195.1, 214], eyes: [1.6, 0] }, MINE = { picture: load("foe-mine.webp"), scale: 72, origin: [210, 210] };
const SALVAGE = { picture: load("salvage.webp"), scale: 20, origin: [163, 130.5], light: [-2.4, 0] };
const turn = (from, to, part) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * part;

export function swarm(c) {
  /** For each of them, which way it looks. */
  const looks = new Map();
  let last = 0;

  function show({ scale, origin }, picture, alpha = 1) {
    if (!picture.naturalWidth || alpha <= 0) return;
    c.globalAlpha = alpha;
    c.drawImage(picture, -origin[0] / scale, -origin[1] / scale, picture.naturalWidth / scale, picture.naturalHeight / scale);
    c.globalAlpha = 1;
  }

  function glow(x, y, reach, colors) {
    const light = c.createRadialGradient(x, y, 0, x, y, reach);
    colors.forEach((color, i) => light.addColorStop(i / (colors.length - 1), color));
    c.fillStyle = light;
    c.fillRect(x - reach, y - reach, reach * 2, reach * 2);
  }

  return {
    /** All of them, on our deck. `salvage` is where on it theirs is. */
    draw({ swarm, nest, nests, isRoused }, salvage, now) {
      const part = 1 - Math.exp(-9 * Math.min(0.1, (now - last) / 1000)), isTick = nests[nest]?.flock === "ticks";
      last = now;
      for (const id of looks.keys()) if (!swarm.some((one) => one.id === id)) looks.delete(id);
      for (const { id, x, y, vx, vy, does } of swarm) {
        // They look where they fly, and at the warmth while they sit around it. Mines have no front, and turn slowly.
        const to = !isTick ? now / 1400 + id : isRoused ? Math.atan2(vy, vx) : Math.atan2(salvage.y - y, salvage.x - x);
        const look = looks.has(id) && isTick ? turn(looks.get(id), to, part) : to;
        looks.set(id, look);
        c.save();
        c.translate(x, y);
        // One that comes at the hull blinks, because it is the one to shoot.
        if (!isTick && does === "dive" && now % 300 < 170) glow(0, 0, 5.5, ["#ff6a2cb0", "#ff4a2640", "#ff4a2600"]);
        c.rotate(look);
        // Their eyes, so that one sees them in the dark, or what they have drunk
        if (!isTick) glow(0, 0, 2.6, ["#bfe9ff50", "#7fc0ff18", "#7fc0ff00"]);
        else if (does !== "digest") glow(...TICK.eyes, 3.4, ["#bfe9ff60", "#7fc0ff1c", "#7fc0ff00"]);
        c.imageSmoothingQuality = "high";
        show(isTick ? TICK : MINE, isTick ? TICK.picture : MINE.picture);
        if (isTick && does === "digest") {
          show(TICK, TICK.fed);
          glow(-0.5, 0, 3.4, ["#ff6a2c80", "#ff4a2628", "#ff4a2600"]);
        }
        c.restore();
      }
    },
    /** Salvage, around 0, 0 in space, with the one warm light that says that there is something to get, as long as it is there. */
    drawSalvage({ x, isCleared }, isBurnt, now) {
      c.save();
      c.rotate(x);
      show(SALVAGE, SALVAGE.picture, isCleared ? 0.45 : 1);
      if (!isCleared && !isBurnt) glow(...SALVAGE.light, 8 + Math.sin(now / 400), ["#ffe2b8", "#ff6a2c70", "#d9431f00"]);
      c.restore();
    },
  };
}
