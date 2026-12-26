// The menu of a run: Esc or its button opens it, and only here can one leave the game. The others play on meanwhile, so it stops nothing.

import { el } from "./kit.js";

/** `onopen` is called before it covers everything, and `onclose` when it is gone again. */
export function menu(main, { onopen, onclose, onexit }) {
  let node = null;
  function close() {
    if (!node) return;
    node.remove();
    node = null;
    onclose();
  }
  function open() {
    if (node) return;
    onopen();
    const back = el("button", { class: "main", onclick: close }, "Keep playing");
    node = el("section", { class: "menu", role: "dialog", ariaModal: "true", ariaLabel: "Menu", onclick: ({ target }) => target === node && close() }, el("div", { class: "panel" }, back, el("button", { onclick: onexit }, "Exit game"), el("p", {}, "The others play on, and you can come back.")));
    main.append(node);
    back.focus({ preventScroll: true });
  }
  return {
    open,
    close,
    get isOpen() {
      return node !== null;
    },
  };
}
