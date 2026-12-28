// The workstation: what each of the guns at the sides is. Changing that costs nothing, and upgrades are for a make, so both guns can use all of them. The rule is `work_bench` in `live/guns.blood`.
//
// W and S choose the gun, and A and D what it is. With a mouse or a finger, one touches it.

import { CHANGES, FULL_AFTER } from "./gun-cards.js";
import { MAKES, looksOf } from "./guns.js";
import { el } from "./kit.js";

/** So long, in milliseconds, a choice is said, so that it can't get lost. */
const SAYS = 300;

export function bench(main) {
  let node = null, rows = [], row = 0, said = 0, saidAt = -Infinity, made = [0, 0];

  function choose(gun, make) {
    row = gun;
    [said, saidAt] = [gun * MAKES.length + make + 1, performance.now()];
  }
  const isSaid = () => performance.now() - saidAt < SAYS;
  /** What it is, or will be in a moment. */
  const makeOf = (gun) => (isSaid() && Math.floor((said - 1) / MAKES.length) === gun ? (said - 1) % MAKES.length : made[gun]);

  function open() {
    row = 0;
    rows = ["Upper gun", "Lower gun"].map((name, gun) => {
      const buttons = MAKES.map((make, i) => {
        const pips = Array.from({ length: FULL_AFTER }, (_, k) => el("i", { class: k === CHANGES - 1 ? "mark" : "" }));
        const picture = el("span", { class: "picture", ariaHidden: "true" });
        return { pips, picture, grade: -1, node: el("button", { tabIndex: -1, onclick: () => choose(gun, i) }, picture, el("b", {}, make.name), el("span", { class: "path", ariaHidden: "true" }, ...pips)) };
      });
      const line = el("p", {});
      return { buttons, line, node: el("div", { class: "gun", role: "group", ariaLabel: name }, el("h3", {}, name), el("div", { class: "makes" }, ...buttons.map(({ node }) => node)), line) };
    });
    node = el("section", { class: "bench panel", ariaLabel: "What our guns are" }, ...rows.map(({ node }) => node));
    main.append(node);
  }

  return {
    get isOpen() {
      return node !== null;
    },
    /** What `pick` in `room.push` has to say, or 0. */
    get pick() {
      return node && isSaid() ? said : 0;
    },
    /** One of the keys for running. */
    press([aside, down]) {
      if (!node) return;
      if (down) row = down > 0 ? 1 : 0;
      if (aside) choose(row, (makeOf(row) + aside + MAKES.length) % MAKES.length);
    },
    /** Call it for every frame. */
    update({ guns, arms }, isAt) {
      if (!isAt) {
        node?.remove();
        node = null;
        return;
      }
      if (!node) open();
      made = guns.map(({ make }) => make);
      rows.forEach(({ buttons, line, node }, gun) => {
        const now = makeOf(gun);
        node.classList.toggle("near", gun === row);
        if (line.textContent !== MAKES[now].line) line.textContent = MAKES[now].line;
        buttons.forEach((button, i) => {
          const { node, pips, picture } = button;
          const { steps, grade } = arms[i], count = steps.reduce((a, b) => a + b, 0);
          node.classList.toggle("on", i === now);
          node.classList.toggle("full", grade === 2);
          // Its outside cuts off what is over its edge, so the barrels show only their first picture.
          if (button.grade !== grade) picture.style.background = looksOf(i, (button.grade = grade));
          if (node.ariaPressed !== String(i === now)) node.ariaPressed = String(i === now);
          pips.forEach((pip, k) => pip.classList.toggle("on", k < count));
        });
      });
    },
  };
}
