// What the gun is that we are at, and what it could be: a small row that is there for as long as we are. 1 to 4 make something else of it, and on a phone one touches it. It can't shoot for a while then. The rule is in `Space.work_gun` in `live/guns.blood`.

import { CHANGES, FULL_AFTER } from "./gun-cards.js";
import { MAKES, looksOf } from "./guns.js";
import { el } from "./kit.js";

/** So long, in milliseconds, a choice is said, so that it can't get lost. */
const SAYS = 300;

export function swap(main) {
  let node = null, buttons = [], said = 0, saidAt = -Infinity;
  const isSaid = () => performance.now() - saidAt < SAYS;
  /** Chooses one of the makes, counted from 1. */
  function choose(n) {
    if (node) [said, saidAt] = [n, performance.now()];
  }

  function open() {
    buttons = MAKES.map((make, i) => {
      const pips = Array.from({ length: FULL_AFTER }, (_, k) => el("i", { class: k === CHANGES - 1 ? "mark" : "" }));
      const picture = el("span", { class: "picture", ariaHidden: "true" }), left = el("i", { class: "left", ariaHidden: "true" });
      const node = el("button", { tabIndex: -1 }, left, el("kbd", { ariaHidden: "true" }, String(i + 1)), picture, el("b", {}, make.name), el("span", { class: "path", ariaHidden: "true" }, ...pips));
      // While another finger is on the stick, there are no clicks.
      node.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        choose(i + 1);
      });
      return { node, pips, picture, left, grade: -1 };
    });
    node = el("section", { class: "swap panel", ariaLabel: "What this gun is" }, ...buttons.map(({ node }) => node));
    main.append(node);
  }

  return {
    choose,
    /** What `pick` in `room.push` has to say, or 0. */
    get pick() {
      return node && isSaid() ? said : 0;
    },
    /** Call it for every frame, with the gun at the side that we are at, or null. */
    update({ arms }, gun) {
      if (!gun) {
        node?.remove();
        node = null;
        said = 0;
        return;
      }
      if (!node) open();
      const now = isSaid() && said ? said - 1 : gun.make;
      buttons.forEach((button, i) => {
        const { node, pips, picture, left } = button, { steps, grade } = arms[i], count = steps.reduce((a, b) => a + b, 0);
        node.classList.toggle("on", i === now);
        node.classList.toggle("full", grade === 2);
        // Its outside cuts off what is over its edge, so the barrels show only their first picture.
        if (button.grade !== grade) picture.style.background = looksOf(i, (button.grade = grade));
        if (node.ariaPressed !== String(i === now)) node.ariaPressed = String(i === now);
        pips.forEach((pip, k) => pip.classList.toggle("on", k < count));
        left.style.scale = `${i === gun.make ? gun.swap : 0} 1`;
      });
    },
  };
}
