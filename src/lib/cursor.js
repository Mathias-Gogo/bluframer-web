/** Moves a cursor element. x, y in px (inside its container); opacity 0 to 1; label is only written when it changes. */
export function placeCursor(el, { x, y, opacity = 1, label }) {
  if (!el) return;
  el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  el.style.opacity = opacity.toFixed(2);
  if (label !== undefined && el.dataset.label !== label) {
    el.dataset.label = label;
    el.querySelector("i").textContent = label;
  }
}
