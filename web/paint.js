// What all the files that draw share: the view, small pictures, soft lights and steel panels.

/** Gets a picture. */
export const load = (src) => Object.assign(new Image(), { src });

/** The short way round, a bit of it in each frame. */
export const turn = (from, to, part) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * part;

/** Whether the person asked for less movement. */
export const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Seconds as `12:05`. */
export const clockOf = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** A picture at `part` of its size. Making a large one much smaller in every frame would flicker. */
export function shrink(picture, part) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
  [canvas.width, canvas.height] = [picture.naturalWidth, picture.naturalHeight].map((long) => Math.max(1, Math.round(long * part)));
  c.imageSmoothingQuality = "high";
  c.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Tools for a canvas. */
export function brush(c) {
  /** A soft light, on whatever is there. */
  function halo(x, y, reach, color, alpha) {
    if (alpha < 0.02) return;
    const light = c.createRadialGradient(x, y, 0, x, y, reach);
    light.addColorStop(0, color);
    light.addColorStop(1, `${color}00`);
    c.globalAlpha = Math.min(1, alpha);
    c.fillStyle = light;
    c.fillRect(x - reach, y - reach, reach * 2, reach * 2);
  }

  /** A line that goes from one place to another in jerks, up to `far` to each side, another one each time. */
  function jag(x, y, toX, toY, far) {
    const long = Math.hypot(toX - x, toY - y) || 1, count = Math.max(3, Math.round(long / Math.max(0.3, far * 1.6))), [ax, ay] = [-(toY - y) / long, (toX - x) / long];
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 1; i < count; i++) {
      const part = i / count, off = (Math.random() * 2 - 1) * far;
      c.lineTo(x + (toX - x) * part + ax * off, y + (toY - y) * part + ay * off);
    }
    c.lineTo(toX, toY);
    c.stroke();
  }

  /** From here on, draw in pixels of the page. */
  const onPage = () => c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);

  /** A sheet of the ship's steel with something on it, in pixels of the page. */
  function drawPanel(x, y, wide, deep) {
    c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    const steel = c.createLinearGradient(0, y, 0, y + deep), cut = 14;
    steel.addColorStop(0, "#1b2028f4");
    steel.addColorStop(1, "#090a0df4");
    c.beginPath();
    for (const [px, py] of [[x + cut, y], [x + wide - cut, y], [x + wide, y + cut], [x + wide, y + deep - cut], [x + wide - cut, y + deep], [x + cut, y + deep], [x, y + deep - cut], [x, y + cut]]) c.lineTo(px, py);
    c.closePath();
    c.fillStyle = steel;
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = "#4a4e57";
    c.stroke();
    c.fillStyle = "#a3182c";
    c.fillRect(x + cut, y - 1, wide - cut * 2, 3);
  }

  function say(text, x, y, size, color, font = "Anton, sans-serif", align = "center") {
    c.font = `${size}px ${font}`;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  return { halo, jag, onPage, drawPanel, say };
}
