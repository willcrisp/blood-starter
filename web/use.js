// What hands can do: the signs for everything that can be used, and the thumb controls for phones, which are a stick on the left and one button on the right. The
// button is only there when there is something to do. What that is, `hold.js` finds out.

import { el } from "./kit.js";

/** A sign for each thing to do, as lines in a square of 24 by 24. The same ones are on the floor and on the button. */
export const SIGNS = {
  steer: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4M12 3v7M4.6 17.2l5.7-4M19.4 17.2l-5.7-4",
  gun: "M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M12 1v7M12 16v7M1 12h7M16 12h7",
  cannon: "M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M12 1v7M12 16v7M1 12h7M16 12h7",
  bench: "M4 8h11M11 4l4 4-4 4M20 16H9M13 12l-4 4 4 4",
  power: "M13 2L5 13.5h6L10 22l9-12.5h-6.5z",
  shoot: "M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M12 1v7M12 16v7M1 12h7M16 12h7",
  take: "M12 15V3M7 8l5-5 5 5M4 14v6h16v-6",
  drop: "M12 3v12M7 10l5 5 5-5M4 14v6h16v-6",
  repair: "M14.7 6.3a5 5 0 0 1 6-3.6l-3.2 3.2.6 2 2 .6 3.2-3.2a5 5 0 0 1-6.6 5.7L8 19.7a2.6 2.6 0 0 1-3.7-3.7l8.7-8.7z",
  spray: "M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z",
  fire: "M12 2.5c1 4 6 6 6 11.5a6 6 0 0 1-12 0c0-2.5 1.2-4 2.5-5.3c.4 1.6 1.2 2.4 2 2.8c-.6-3.5.2-6.5 1.5-9zM12 20a2.6 2.6 0 0 1-2.6-2.6c0-1.5 1.6-2.2 2.6-3.9c1 1.7 2.6 2.4 2.6 3.9a2.6 2.6 0 0 1-2.6 2.6z",
  crate: "M4 7.5l8-4 8 4v9l-8 4-8-4zM4 7.5l8 4 8-4M12 11.5v9",
  reload: "M19.5 12a7.5 7.5 0 1 1-2.4-5.5M17.5 2v5h-5",
  throw: "M3 17c3-9 11-12 16-8M15 3.5l4.5 5.5-6.5 1.5M3 21h6",
  dash: "M21 5l-9 7 9 7M14 5l-9 7 9 7M8 9l-6 3 6 3",
  step: "M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4M3 9v6M21 9v6",
  jump: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7.5a4.5 4.5 0 1 1-4.5 4.5M12 10.6a1.4 1.4 0 1 0 0 2.8a1.4 1.4 0 1 0 0-2.8",
  whip: "M20 12a8 8 0 1 0-3 6.2M20 5v7h-7",
  brake: "M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8",
  leave: "M6 6l12 12M18 6 6 18",
};
/** What the button says, in one word. */
export const WORDS = { steer: "Steer", gun: "Gun", cannon: "Cannon", bench: "Guns", power: "Power", shoot: "Shoot", take: "Take", drop: "Drop", repair: "Repair", spray: "Spray", reload: "Reload", throw: "Throw", dash: "Dash", step: "Aside", brake: "Brake", leave: "Leave" };

/** So far the stick goes from its middle, in pixels, and less than this part of it counts as nothing. */
const FAR = 52, STILL = 0.16;

/** Something to press. It reacts to the finger that comes down, and not to one that goes up again, as a click would. */
function pad(name, onpress, onrelease = () => {}) {
  const sign = document.createElementNS("http://www.w3.org/2000/svg", "path"), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), word = el("span", {});
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.append(sign);
  const node = el("button", { class: `pad ${name} gone`, tabIndex: -1 }, svg, word);
  let shown = null;
  node.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    node.setPointerCapture(event.pointerId);
    onpress(shown);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) node.addEventListener(type, () => onrelease());
  node.addEventListener("contextmenu", (event) => event.preventDefault());
  return {
    node,
    /** Shows one of `SIGNS`, or goes away. `isOff` is for what is there, but can't be used now. */
    show(kind, isOff = false) {
      node.classList.toggle("gone", !kind);
      node.classList.toggle("main", Boolean(kind) && !isOff);
      if (!kind || kind === shown) return (shown = kind);
      shown = kind;
      sign.setAttribute("d", SIGNS[kind]);
      word.textContent = WORDS[kind];
    },
  };
}

/** The stick and the buttons. `onuse` gets what the button said when it was pressed, `onleave` is for the small one above it, at a post or with an extinguisher in our hands, `onreload` for the one next to it, which loads the cannon and throws the ship aside at the helm, and `onbrake` for the autobrake. */
export function thumbs(main, { onuse, onleave, onreload, onbrake }) {
  const knob = el("i", {}), base = el("div", { class: "stick", ariaHidden: "true" }, knob);
  let finger = null, from = [0, 0];
  const self = {
    /** Where the stick is, each from -1 to 1. */
    x: 0, y: 0,
    /** Whether the button is held down. */
    isDown: false,
    /** Whether the last thing that someone did here was with a finger. */
    isTouch: matchMedia("(pointer: coarse)").matches,

    /** A finger comes down on the ship. The stick jumps to it, so that nobody has to look for it. */
    press(event) {
      if (finger !== null) return;
      finger = event.pointerId;
      from = [event.offsetX, event.offsetY];
      base.style.translate = `${from[0]}px ${from[1]}px`;
      base.classList.add("held");
      self.move(event);
    },
    move(event) {
      if (event.pointerId !== finger) return;
      const dx = event.offsetX - from[0], dy = event.offsetY - from[1], long = Math.hypot(dx, dy), part = Math.min(1, long / FAR);
      [self.x, self.y] = part < STILL ? [0, 0] : [(dx / long) * part, (dy / long) * part];
      knob.style.translate = long ? `${(dx / long) * part * FAR}px ${(dy / long) * part * FAR}px` : "";
    },
    release(event) {
      if (event && event.pointerId !== finger) return;
      finger = null;
      self.x = self.y = 0;
      // Back to where it waits, which is in the style sheet.
      base.style.translate = knob.style.translate = "";
      base.classList.remove("held");
    },
    /** What the buttons are for now: `use` and `isOff` for the large one, whether we are at a post, can put something down while the large one does something else, need the stick, can load, whether that is just right now, whether the ship can be thrown aside, and not just yet, and whether there is an autobrake, and it is on. */
    show({ use = null, isOff = false, isPost = false, canDrop = false, hasStick = true, canReload = false, isRight = false, canStep = false, isStepOff = false, canBrake = false, isAuto = false }) {
      main.classList.toggle("touch", self.isTouch);
      base.classList.toggle("gone", !hasStick);
      large.show(use, isOff);
      small.show(isPost ? "leave" : canDrop ? "drop" : null);
      again.show(canReload ? "reload" : canStep ? "step" : null, isStepOff);
      again.node.classList.toggle("now", isRight);
      brake.show(canBrake ? "brake" : null);
      brake.node.classList.toggle("on", isAuto);
      brake.node.ariaPressed = String(isAuto);
    },
  };
  const large = pad("use", (kind) => {
    self.isDown = true;
    if (kind) onuse(kind);
  }, () => (self.isDown = false));
  const small = pad("away", onleave);
  const again = pad("again", onreload);
  const brake = pad("brake", onbrake);
  main.append(base, brake.node, again.node, small.node, large.node);
  return self;
}
