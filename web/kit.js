// A small helper for making elements. There is no framework.

/** A large number, as people write it: 12,480. */
export const count = (n) => n.toLocaleString("en");

/** Makes an element: `el("button", { class: "big", onclick }, "Text", child)`. */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "class") node.className = value;
    else if (key.startsWith("aria-") || key.startsWith("data-")) node.setAttribute(key, value);
    else if (key.startsWith("--")) node.style.setProperty(key, value);
    else node[key] = value;
  }
  node.append(...children);
  return node;
}
