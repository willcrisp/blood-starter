// The maps that a crew can choose from. The lobby lies in the chosen one: the storm around it, our ship, and whoever makes it hard. What is different there is in `live/maps.blood`, in the same order.

import { el } from "./kit.js";

/** `line` is what one has to know, `calm` how far the storm is, as a part of the way to the edge of the screen, and `foes` who is there: `[picture, x, y, width, turned]`, all in percent, and in degrees. The middle is for our ship. */
export const MAPS = [
  { name: "The Calm", line: "Survive the storm for 30 minutes", calm: 0.96, foes: [["foe-tick", 21, 34, 5, 100], ["foe-tick", 77, 24, 4, 250], ["foe-tick", 84, 62, 6, 290]] },
  { name: "The Minefield", line: "Mines from the start, and many of them", calm: 0.96, foes: [["foe-mine", 14, 40, 8, 0], ["foe-mine", 31, 20, 4, 40], ["foe-mine", 69, 26, 5, 20], ["foe-mine", 86, 52, 9, 70], ["foe-mine", 27, 74, 5, 10]] },
  { name: "Raider Country", line: "Skiffs and shieldbacks come early", calm: 0.96, foes: [["foe-shieldback", 82, 44, 12, 180], ["foe-skiff", 17, 30, 9, 30], ["foe-skiff", 25, 68, 7, -30], ["foe-skiff", 68, 19, 5, 160]] },
  { name: "The Narrows", line: "The storm is much closer", calm: 0.62, foes: [["foe-tick", 32, 32, 3.5, 60], ["foe-tick", 69, 60, 4, 280]] },
  { name: "Feeding Time", line: "All of the Hungry, and more of them", calm: 0.96, foes: [["foe-brood", 83, 42, 17, 180], ["foe-clinger", 16, 32, 9, 40], ["foe-clinger", 27, 74, 6, -40], ["foe-tick", 67, 20, 4, 220], ["foe-tick", 34, 16, 4, 130]] },
];

export const mapName = (map) => MAPS[map - 1]?.name ?? "";

/** Whoever is on a map. Each drifts a bit, in its own time. */
const foesOf = ({ foes }) => foes.map(([src, x, y, width, turned], i) => el("img", { src: `${src}.webp`, alt: "", "--x": `${x}%`, "--y": `${y}%`, "--wide": width, "--turned": `${turned}deg`, "--late": `${-i * 3.7}s` }));

/** The chosen map, and a line with a stop for each of them. `onpick` gets the number of the one that was chosen, from 1. */
export function mapPicker(onpick) {
  const foes = el("div"), scene = el("div", { class: "scene", "aria-hidden": "true" }, el("i"), el("div", {}, el("img", { class: "ship", src: "ember-roof.webp", alt: "" }), foes));
  const name = el("h2"), line = el("p"), stops = MAPS.map((map, i) => el("button", { type: "button", onclick: () => onpick(i + 1) }));
  let shown = 0;
  return {
    node: el("section", { class: "maps" }, scene, el("div", { role: "status" }, name, line), el("div", { class: "route", role: "group", ariaLabel: "Map" }, ...stops)),
    /** `mostMaps` is the highest one that this crew has opened. */
    update({ map, mostMaps }) {
      stops.forEach((stop, i) => {
        const isLocked = i >= mostMaps;
        stop.disabled = isLocked;
        stop.ariaPressed = String(i + 1 === map);
        stop.ariaLabel = isLocked ? `${MAPS[i].name}, locked` : MAPS[i].name;
        stop.title = isLocked ? `Beat ${MAPS[i - 1].name} first` : MAPS[i].name;
      });
      if (map === shown) return;
      shown = map;
      const it = MAPS[map - 1];
      name.textContent = it.name;
      line.textContent = it.line;
      scene.style.setProperty("--calm", it.calm);
      foes.replaceChildren(...foesOf(it));
    },
  };
}
