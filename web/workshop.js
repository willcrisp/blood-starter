// The console in the workshop, where crates turn into a better ship. It shows the ship from above: one picks the ship itself or one of its guns, sees what it can do, and what the next crate would change.
// The rules are in `live/fit.blood` and `live/guns.blood`.

import { el } from "./kit.js";

const STEPS = 3, ARMOR = 1 / 3;
/** How fast the ship is without anything built in, `SLOW` in web/mission.js for 1 km/s, and how much it brakes: `CRUISE` and `THRUST` in live/space.blood. */
const CRUISE = 16, SLOW = 6, THRUST = 7;
const degrees = (angle) => Math.round((angle * 180) / Math.PI);

/** The signs of what can be made better, as lines in a square of 24 by 24. */
const LINES = {
  speed: "M4 6l6 6-6 6M11 6l6 6-6 6",
  turning: "M5 14a7.5 7.5 0 1 1 3.5 5M5 14l-3-3.5M5 14l3.5-3",
  brakes: "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M8 12h8",
  foam: "M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9.5c-4.5-1.5-8-4.5-8-9.5V6z",
  damage: "M12 2.5l2.2 6 6-2-3.2 5.5 5 3.5-6.2.7.7 6-4.5-4.4-4.5 4.4.7-6-6.2-.7 5-3.5L3.8 6.5l6 2z",
  heat: "M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0M12 9v8",
  bolt: "M13 2 5 13.5h6L10 22l9-12.5h-6.5z",
  width: "M12 4v16M8 8l-4 4 4 4M16 8l4 4-4 4",
  targets: "M4 12h5M9 12l7-6M9 12l7 6M18 3.5a2 2 0 1 0 0 4a2 2 0 1 0 0-4M18 16.5a2 2 0 1 0 0 4a2 2 0 1 0 0-4",
  reach: "M3 12h15M13 7l5 5-5 5M21 5v14",
};

/** What the ship itself can get, in the same order as in live/fit.blood: what it is called in `space.fit`, its word, and what each step gives, of everything that is built in. */
export const BARS = [
  ["speed", "Speed", (step) => `${((CRUISE + 4 * step) / SLOW).toFixed(1)} km/s`],
  ["turning", "Turning", (step) => `${degrees(0.25 + 0.05 * step)}°/s`],
  ["brakes", "Brakes", (step, fit) => `${((CRUISE + 4 * fit.speed) / (THRUST + 2 * step)).toFixed(1)} s to stop`],
  ["foam", "Foam", (step) => ["None", "Slows fires", "Kills fires", "Kills them fast"][step]],
  ["shield", "Shields", (step) => (step ? `Stops ${step}` : "None")],
];

/** The makes of guns, in the order of `Make` in live/guns.blood, with its tables, but a hit counts as 10 here. `parts` are what can be made better, `[sign, word, one for each step, unit]`, `second` is what
 * it does in a second, and `reach` how far it goes. */
export const MAKES = [
  { name: "Gatling", about: "Quick, but armor stops most of it", pictures: ["gun-barrels.webp", "gun-base.webp"], armor: ARMOR,
    parts: [["damage", "Damage", [10, 14, 19, 25], ""], ["speed", "Rate of fire", [10, 13, 16, 20], " /s"], ["heat", "Until too hot", [40, 50, 67, 100], " shots"]], second: ([damage, rate]) => damage * rate, reach: () => 45 },
  { name: "Rail gun", about: "Hold to charge, let go to shoot through all", pictures: ["gun-rail.webp"], armor: 1,
    parts: [["damage", "Damage", [140, 200, 270, 360], ""], ["bolt", "Charge", [3, 2.4, 1.9, 1.4], " s"], ["width", "Beam", [1.6, 3, 4.8, 7], " m wide"]], second: ([damage, charge]) => damage / (charge + 1), reach: () => 110 },
  { name: "Lightning", about: "Finds its target, jumps on, and stops shells", pictures: ["gun-lightning.webp"], armor: 1,
    parts: [["damage", "Damage", [14, 20, 27, 36], ""], ["speed", "Rate of fire", [2, 2.5, 3.3, 4], " /s"], ["targets", "Jumps", [2, 3, 4, 6], " targets"]], second: ([damage, rate]) => damage * rate, reach: () => 46 },
  { name: "Flames", about: "Burns all that is close", pictures: ["gun-flame.webp"], armor: 1,
    parts: [["damage", "Damage", [70, 95, 130, 180], " /s"], ["reach", "Reach", [20, 25, 31, 38], " m"], ["width", "Width", [0.28, 0.4, 0.54, 0.72], "°"]], second: ([damage]) => damage, reach: ([, reach]) => reach },
];
/** What each part of a gun is at now. */
export const valuesOf = ({ make, steps }) => MAKES[make].parts.map(([, , values], i) => values[steps[i]]);

/** How many things there are to ask for at one gun: its make, and each step of its parts. */
const ASKS = MAKES.length + 3 * STEPS;
/** What to send for a step of a bar, for another make, and for a step of a part of a gun, as `Space.build` reads it. */
const pickBar = (bar, step) => 1 + bar * STEPS + step, pickMake = (gun, make) => 1 + BARS.length * STEPS + gun * ASKS + make, pickPart = (gun, part, step) => pickMake(gun, MAKES.length + part * STEPS + step);

/** Where the picture of the ship is cut, in units of the deck, and where on it the ship and its guns are to be picked: the middle of each, the guns in their order. */
const CUT = { left: -16, top: -17, wide: 184, deep: 56 }, SHIP_PICTURE = { left: -52, top: -20, wide: 264, deep: 62 };
const SPOTS = [[140, 11], [40, -5], [71, -5], [107, -5], [40, 27], [69, 27], [109, 27]];

function sign(lines) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path"), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  path.setAttribute("d", lines);
  svg.append(path);
  return svg;
}
const quiet = (event) => event.preventDefault();
const gunPicture = () => el("i", { class: "gun", ariaHidden: "true" });
const showGun = (node, make) => {
  node.style.backgroundImage = MAKES[make].pictures.map((src) => `url(${src})`).join();
  node.style.backgroundSize = MAKES[make].pictures.map((src) => (src === "gun-barrels.webp" ? "800% 100%" : "100% 100%")).join();
};

/** The panel. `onpick` gets what to send when somebody chose something. */
export function workshop(main, onpick) {
  /** What is picked: 0 is the ship, and then the guns. `line` is what about it: a bar of the ship, or for a gun 0 for its make and then its parts. `make` is the one that we look at, which it may not be yet. */
  let target = 0, line = 0, make = 0;
  let space = null, shown = "", built = "", builtAt = 0;
  const crates = el("p", { class: "crates", role: "status" });
  // The ship, with its guns
  const spots = SPOTS.map(([x, y], i) => {
    const picture = i ? gunPicture() : sign(LINES.speed), level = el("b", {});
    const node = el("button", { class: `spot ${i ? (y < 0 ? "upper" : "lower") : "whole"}`, tabIndex: -1, onpointerdown: quiet, onclick: () => pickTarget(i) }, picture, level);
    node.style.left = `${((x - CUT.left) / CUT.wide) * 100}%`;
    node.style.top = `${((y - CUT.top) / CUT.deep) * 100}%`;
    return { node, picture, level };
  });
  const chart = el("div", { class: "chart" }, ...spots.map(({ node }) => node));
  chart.style.aspectRatio = `${CUT.wide} / ${CUT.deep}`;
  chart.style.backgroundSize = `${(SHIP_PICTURE.wide / CUT.wide) * 100}% ${(SHIP_PICTURE.deep / CUT.deep) * 100}%`;
  chart.style.backgroundPosition = `${((CUT.left - SHIP_PICTURE.left) / (SHIP_PICTURE.wide - CUT.wide)) * 100}% ${((CUT.top - SHIP_PICTURE.top) / (SHIP_PICTURE.deep - CUT.deep)) * 100}%`;
  // What it is, and what it can do
  const title = el("h2", {}), about = el("p", { class: "about" });
  const makes = MAKES.map(({ name }, i) => {
    const picture = gunPicture(), node = el("button", { class: "make", tabIndex: -1, onpointerdown: quiet, onclick: () => (line === 0 && make === i ? self.build() : ([line, make] = [0, i])) }, picture, el("b", {}, name));
    showGun(picture, i);
    return node;
  });
  const kinds = el("div", { class: "makes" }, ...makes);
  const facts = ["Per second", "On armor", "Range"].map((word) => ({ word, value: el("b", {}) }));
  const sums = el("dl", { class: "facts" }, ...facts.map(({ word, value }) => el("div", {}, el("dt", {}, word), el("dd", {}, value))));
  const rows = Array.from({ length: BARS.length }, (_, i) => {
    const mark = sign(""), word = el("b", {}), now = el("span", { class: "now-is" }), next = el("span", { class: "next-is" }), pips = Array.from({ length: STEPS }, () => el("i", {}));
    const node = el("button", { class: "bar", tabIndex: -1, onpointerdown: quiet, onclick: () => pickLine(i + (target ? 1 : 0)) }, mark, word, el("span", { class: "pips", ariaHidden: "true" }, ...pips), now, next);
    return { node, mark, word, now, next, pips };
  });
  const buy = el("button", { class: "buy", tabIndex: -1, onpointerdown: quiet, onclick: () => self.build() });
  const box = el("section", { class: "panel workshop gone", ariaLabel: "Workshop" },
    el("div", { class: "left" }, el("header", {}, title, crates), chart, kinds, about),
    el("div", { class: "right" }, sums, el("div", { class: "bars" }, ...rows.map(({ node }) => node)), buy));
  main.append(box);

  const gunNow = () => space.guns[target - 1];
  function pickTarget(to) {
    // From the ship to a gun and back, the line starts again: they are not about the same things.
    if (!to !== !target) line = to ? 1 : 0;
    target = to;
    if (target && space) make = gunNow().make;
  }
  function pickLine(to) {
    if (to === line) return self.build();
    line = to;
    if (target) make = gunNow().make;
  }
  /** What a crate would do now: `{ pick, word, isFull }`, and no `pick` where there is nothing to do. */
  function offer() {
    if (!target) {
      const [name, word] = BARS[line], step = space.fit[name];
      return step < STEPS ? { pick: pickBar(line, step), word: `Better ${word.toLowerCase()}` } : { word: "As good as it gets" };
    }
    const gun = gunNow();
    if (line === 0) return make === gun.make ? { word: "Built in" } : { pick: pickMake(target - 1, make), word: `Build in the ${MAKES[make].name.toLowerCase()}` };
    const step = gun.steps[line - 1];
    return step < STEPS ? { pick: pickPart(target - 1, line - 1, step), word: `Better ${MAKES[gun.make].parts[line - 1][1].toLowerCase()}` } : { word: "As good as it gets" };
  }

  function show() {
    const { fit, guns } = space, { pick, word } = offer();
    // Little boxes, as many as there are to spend
    crates.replaceChildren(...(fit.crates ? [...Array.from({ length: Math.min(fit.crates, 4) }, () => el("i", {})), ...(fit.crates > 4 ? [`${fit.crates}`] : [])] : ["No crates"]));
    crates.ariaLabel = `${fit.crates} crates to spend`;
    spots.forEach(({ node, picture, level }, i) => {
      const gun = guns[i - 1], done = gun ? gun.steps[0] + gun.steps[1] + gun.steps[2] : BARS.reduce((all, [name]) => all + fit[name], 0);
      if (gun) showGun(picture, gun.make);
      level.textContent = done ? `+${done}` : "";
      node.classList.toggle("chosen", i === target);
      node.ariaLabel = `${gun ? `Gun ${i}, ${MAKES[gun.make].name}` : "Ship"}, ${done} better`;
    });
    title.textContent = target ? `Gun ${target}` : "Ship";
    kinds.hidden = sums.hidden = about.hidden = !target;
    const say = (row, [lines, name, now, next], step, isChosen) => {
      row.mark.firstChild.setAttribute("d", LINES[lines]);
      row.word.textContent = name;
      row.now.textContent = now;
      row.next.textContent = next ?? "";
      row.node.classList.toggle("chosen", isChosen);
      row.node.ariaDisabled = String(!next || !fit.crates);
      row.node.ariaLabel = `${name}: ${now}${next ? `, next ${next}` : ""}, ${step} of ${STEPS}`;
      row.pips.forEach((pip, k) => (pip.className = k < step ? "full" : k === step && fit.crates ? "next" : ""));
    };
    rows.forEach((row, i) => {
      row.node.hidden = target > 0 && i >= 3;
      if (row.node.hidden) return;
      if (!target) {
        const [name, called, value] = BARS[i], step = fit[name];
        return say(row, [name, called, value(step, fit), step < STEPS ? value(step + 1, fit) : null], step, line === i);
      }
      const { steps } = gunNow(), [lines, called, values, unit] = MAKES[make].parts[i], value = (step) => `${unit === "°" ? degrees(values[step]) : values[step]}${unit}`;
      say(row, [lines, called, value(steps[i]), steps[i] < STEPS ? value(steps[i] + 1) : null], steps[i], line === i + 1);
    });
    if (target) {
      const gun = gunNow(), factsOf = ({ make, steps }) => {
        const values = valuesOf({ make, steps });
        return [Math.round(MAKES[make].second(values)), `${Math.round(MAKES[make].armor * 100)}%`, `${MAKES[make].reach(values)} m`];
      };
      // With the make that we look at, or with the step that we could buy
      const before = factsOf(gun), after = factsOf({ make, steps: gun.steps.map((step, i) => (line === i + 1 && step < STEPS ? step + 1 : step)) });
      facts.forEach(({ value }, i) => value.replaceChildren(`${before[i]}`, ...(after[i] === before[i] ? [] : [el("em", { class: parseFloat(after[i]) < parseFloat(before[i]) ? "less" : "" }, `${after[i]}`)])));
      about.textContent = MAKES[make].about;
      makes.forEach((node, i) => {
        node.classList.toggle("fitted", i === gun.make);
        node.classList.toggle("chosen", line === 0 && i === make);
        node.ariaPressed = String(i === gun.make);
      });
    }
    buy.replaceChildren(el("kbd", {}, "Enter"), pick && !fit.crates ? "No crates" : word, ...(pick && fit.crates ? [el("i", {})] : []));
    buy.disabled = !pick || !fit.crates;
  }

  const self = {
    /** Call it for every frame, with what `room.space` is and whether we stand at the console. */
    update(now, isHere) {
      space = now;
      box.classList.toggle("gone", !isHere);
      // Somebody else can have changed the gun that we look at.
      if (target && line > 0) make = gunNow().make;
      const state = isHere ? JSON.stringify([space.fit, space.guns.map(({ make, steps }) => [make, steps]), target, line, make]) : "";
      if (state === shown) return;
      shown = state;
      if (isHere) show();
    },
    /** Goes up or down by so many lines, and to the side: to the next gun, or on the line with the makes, to the next of those. */
    move(aside, down) {
      if (!space) return;
      const count = target ? 4 : BARS.length;
      if (down) {
        line = (line + down + count) % count;
        if (target) make = gunNow().make;
      }
      if (!aside) return;
      if (target && line === 0) make = (make + aside + MAKES.length) % MAKES.length;
      else pickTarget((target + aside + SPOTS.length) % SPOTS.length);
    },
    /** Whether there is something to spend on what is chosen. */
    canBuild: () => Boolean(space?.fit.crates && offer().pick),
    build() {
      // Twice in a moment on the same line is a slip of the finger.
      if (!self.canBuild() || (built === `${target} ${line}` && performance.now() - builtAt < 250)) return;
      [built, builtAt] = [`${target} ${line}`, performance.now()];
      onpick(offer().pick);
    },
  };
  return self;
}
