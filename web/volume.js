// How loud the game is: a button in the corner, on every screen, that opens a slider. Each browser remembers its own.

import { el } from "./kit.js";
import { play, setVolume, take } from "./sound.js";

/** The speaker, and what stands next to it: two waves, one or a cross. */
const SPEAKER = "M4 9.5v5h3.5L12 19V5L7.5 9.5z", LOUD = "M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.3a8 8 0 0 1 0 11.4", SOFT = "M15.5 9a4.2 4.2 0 0 1 0 6", OFF = "M15.5 9.5l5 5M20.5 9.5l-5 5";

export function volume() {
  const sign = document.createElementNS("http://www.w3.org/2000/svg", "path"), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.append(sign);
  const kept = localStorage.getItem("volume"), slider = el("input", { type: "range", min: 0, max: 100, step: 5, value: kept ?? 50, ariaLabel: "Volume" });
  const button = el("button", { title: "Volume", ariaLabel: "Volume", ariaExpanded: "false", onclick: () => open(!box.classList.contains("open")) }, svg), box = el("section", { class: "volume" }, button, slider);
  function open(isOpen) {
    box.classList.toggle("open", isOpen);
    button.ariaExpanded = String(isOpen);
    // The keys are for the ship again.
    if (!isOpen && box.contains(document.activeElement)) (document.querySelector("canvas") ?? document.activeElement.blur())?.focus({ preventScroll: true });
  }
  function change() {
    const part = slider.valueAsNumber / 100;
    setVolume(part);
    sign.setAttribute("d", SPEAKER + (part > 0.5 ? LOUD : part ? SOFT : OFF));
    slider.style.setProperty("--part", `${part * 100}%`);
  }
  slider.addEventListener("input", () => {
    change();
    localStorage.setItem("volume", slider.value);
    // So that one hears how loud that is.
    play(take, 1);
  });
  // The arrow keys move the slider here, and not the mech.
  slider.addEventListener("keydown", (event) => {
    if (event.key === "Escape") open(false);
    event.stopPropagation();
  });
  addEventListener("pointerdown", (event) => box.contains(event.target) || open(false), { capture: true });
  change();
  document.body.append(box);
}
