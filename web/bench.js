// The workstation: what each of the guns at the sides is. Changing that costs nothing, and a gun forgets none of its upgrades. The rule is `work_bench` in `live/guns.blood`.
//
// W and S choose the gun, and A and D what it is. With a mouse or a finger, one touches it.

import { MAKES } from "./guns.js";
import { el } from "./kit.js";

const PICTURES = ["base", "rail", "lightning", "flame"];
/** How a gun looks after so many upgrades, as layers of `background`: the same pictures as on the hull, and for the Gatling its barrels over them, as in `web/guns.js`. The first ones are three quarters as large as those after them. */
function looksOf(make, grade) {
  const body = `url(gun-${PICTURES[make]}${grade ? `-${grade}` : ""}.webp) 50% 50% / ${grade ? "100% 100%" : "75% 79%"} no-repeat`;
  const barrels = (y, high) => `url(gun-barrels.webp) -2.5% ${y}% / 600% ${high}% no-repeat`;
  return make ? body : [...(grade === 2 ? [barrels(23, 59), barrels(77, 59)] : [barrels(50, 79)]), body].join();
}
/** After so many steps on its path, a gun changes, and after so many, it can get to full power: `CHANGES` and `FULL_AFTER` in Blood. */
const CHANGES = 3, FULL_AFTER = 8;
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
    update({ guns }, isAt) {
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
          const { steps, grade } = guns[gun].paths[i], count = steps.reduce((a, b) => a + b, 0);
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
