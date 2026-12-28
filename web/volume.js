// How loud the game is: a button in the corner, on every screen, that opens three sliders: for the sounds, for all weapons, and for the music. Each browser remembers its own.

import { el } from "./kit.js";
import { play, setGuns, setMusic, setVolume, shell, take } from "./sound.js";

/** The speaker, and what stands next to it: two waves, one or a cross. */
const SPEAKER = "M4 9.5v5h3.5L12 19V5L7.5 9.5z", LOUD = "M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.3a8 8 0 0 1 0 11.4", SOFT = "M15.5 9a4.2 4.2 0 0 1 0 6", OFF = "M15.5 9.5l5 5M20.5 9.5l-5 5";

/** A slider, called `key` where the browser keeps it, which starts at `first`. `onpart` gets how far it is, from 0 to 1. */
function slide(name, key, first, onpart, onmove) {
  const slider = el("input", { type: "range", min: 0, max: 100, step: 5, value: localStorage.getItem(key) ?? first });
  function change() {
    const part = slider.valueAsNumber / 100;
    slider.style.setProperty("--part", `${part * 100}%`);
    onpart(part);
  }
  slider.addEventListener("input", () => {
    change();
    localStorage.setItem(key, slider.value);
    onmove?.();
  });
  change();
  return el("label", {}, name, slider);
}

export function volume() {
  const sign = document.createElementNS("http://www.w3.org/2000/svg", "path"), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.append(sign);
  let sounds = 0, guns = 0, music = 0;
  function draw() {
    const most = Math.max(sounds, guns, music);
    sign.setAttribute("d", SPEAKER + (most > 0.5 ? LOUD : most ? SOFT : OFF));
  }
  const sliders = el("div", { class: "sliders" },
    // So that one hears how loud that is.
    slide("Sounds", "volume", 50, (part) => (setVolume((sounds = part)), draw()), () => play(take, 1)),
    // Whoever has turned the sounds down before these had sliders of their own doesn't want them louder than those.
    slide("Guns", "guns", localStorage.getItem("volume") ?? 50, (part) => (setGuns((guns = part)), draw()), () => play(shell, 1)),
    slide("Music", "music", localStorage.getItem("volume") ?? 50, (part) => (setMusic((music = part)), draw())));
  const button = el("button", { title: "Volume", ariaLabel: "Volume", ariaExpanded: "false", onclick: () => open(!box.classList.contains("open")) }, svg), box = el("section", { class: "volume" }, button, sliders);
  function open(isOpen) {
    box.classList.toggle("open", isOpen);
    button.ariaExpanded = String(isOpen);
    // The keys are for the ship again.
    if (!isOpen && box.contains(document.activeElement)) (document.querySelector("canvas") ?? document.activeElement.blur())?.focus({ preventScroll: true });
  }
  // The arrow keys move a slider here, and not the mech.
  sliders.addEventListener("keydown", (event) => {
    if (event.key === "Escape") open(false);
    event.stopPropagation();
  });
  addEventListener("pointerdown", (event) => box.contains(event.target) || open(false), { capture: true });
  document.body.append(box);
}
