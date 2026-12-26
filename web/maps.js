// The maps that a crew can choose from, as small pictures of the calm with whoever makes each of them hard. What is different there is in `live/maps.blood`, in the same order.

import { el } from "./kit.js";

/** `line` is what one has to know, `calm` how much of the picture the storm leaves free, and `foes` who is on it: `[picture, x, y, width, turned]`, all in percent, and in degrees. */
export const MAPS = [
  { name: "The Calm", line: "Survive the storm for 30 minutes", calm: 47, foes: [["foe-tick", 22, 30, 13, 150], ["foe-tick", 76, 26, 11, 200], ["foe-tick", 80, 66, 12, 280]] },
  { name: "The Minefield", line: "Mines from the start, and many of them", calm: 47, foes: [["foe-mine", 20, 34, 17, 0], ["foe-mine", 40, 14, 12, 40], ["foe-mine", 70, 22, 18, 20], ["foe-mine", 84, 58, 14, 70], ["foe-mine", 60, 82, 16, 10], ["foe-mine", 26, 76, 13, 50]] },
  { name: "Raider Country", line: "Skiffs and shieldbacks come early", calm: 47, foes: [["foe-shieldback", 78, 40, 24, 180], ["foe-skiff", 24, 24, 20, 40], ["foe-skiff", 20, 70, 19, -40], ["foe-skiff", 66, 80, 18, 220]] },
  { name: "The Narrows", line: "The storm is much closer", calm: 28, foes: [["foe-tick", 28, 40, 9, 0], ["foe-tick", 71, 62, 9, 180]] },
  { name: "Feeding Time", line: "All of the Hungry, and more of them", calm: 47, foes: [["foe-brood", 79, 34, 32, 160], ["foe-clinger", 20, 28, 18, 40], ["foe-clinger", 30, 78, 17, -50], ["foe-tick", 60, 82, 11, 240], ["foe-tick", 50, 14, 10, 100]] },
];

export const mapName = (map) => MAPS[map - 1]?.name ?? "";

/** What a map looks like from far above. */
export function mapPicture({ calm, foes }) {
  const place = (src, x, y, width, turned) => {
    const image = el("img", { src: `${src}.webp`, alt: "" });
    Object.assign(image.style, { left: `${x}%`, top: `${y}%`, width: `${width}%`, rotate: `${turned}deg` });
    return image;
  };
  return el("span", { class: "sky", "--calm": `${calm}%`, "aria-hidden": "true" }, place("ember-roof", 50, 50, 24, -20), ...foes.map((foe) => place(...foe)));
}

/** All of them in a row, for the lobby. `onpick` gets the number of the one that was chosen, from 1. */
export function mapPicker(onpick) {
  const line = el("p", { class: "goal", role: "status" });
  const choices = MAPS.map((map, i) => el("button", { type: "button", onclick: () => onpick(i + 1) }, mapPicture(map), el("b", {}, map.name)));
  return {
    node: el("section", { class: "maps" }, el("div", { class: "choices", role: "group", ariaLabel: "Map" }, ...choices), line),
    /** `most` is the highest one that this crew has opened. */
    update({ map, mostMaps }) {
      choices.forEach((choice, i) => {
        const isLocked = i >= mostMaps, is = i + 1 === map;
        choice.disabled = isLocked;
        choice.ariaPressed = String(is);
        choice.ariaLabel = isLocked ? `${MAPS[i].name}, locked` : MAPS[i].name;
        choice.title = isLocked ? `Beat ${MAPS[i - 1].name} first` : "";
        // On a phone they don't all fit
        if (is && !choice.classList.contains("on")) choice.parentNode.scrollTo?.({ left: choice.offsetLeft - 60, behavior: "instant" });
        choice.classList.toggle("on", is);
      });
      line.textContent = MAPS[map - 1].line;
    },
  };
}
