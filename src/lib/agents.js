/* The wandering cursors in the hero.
 *
 * Each agent glides to a spot on one of the photos (a soft spring, so it curves and settles rather than
 * sliding in a straight line), rests there for a moment while its label says what it is "doing", then
 * picks another photo. No DOM in here: the page passes in where the photos are.
 */

export const TASKS = [
  "Reading the photo", "Lifting shadows", "Warming skin tones", "Recovering highlights",
  "Matching the batch", "Balancing the light", "Finding the crop", "Evening out colour",
];

/** One step of a critically damped spring (no overshoot, no wobble). Mutates `a` = { x, y, vx, vy }. */
export function stepSpring(a, tx, ty, dt, stiffness = 12) {
  const damping = 2 * Math.sqrt(stiffness);
  const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; // small fixed steps keep it stable at any frame rate
  for (let i = 0; i < n; i++) {
    a.vx += (stiffness * (tx - a.x) - damping * a.vx) * h;
    a.vy += (stiffness * (ty - a.y) - damping * a.vy) * h;
    a.x += a.vx * h;
    a.y += a.vy * h;
  }
}

export function makeAgent(id, name, color, x = 0, y = 0) {
  return { id, name, color, x, y, vx: 0, vy: 0, tx: x, ty: y, photo: -1, mode: "wait", until: 0, task: TASKS[0], ti: id };
}

/**
 * Advances one agent. `rects` are the photos as { x, y, w, h } (same space as the agent); `taken` is the set of
 * photo indexes other agents are on. `now` is seconds. `rnd` is a function returning 0..1.
 * Returns true on the frame the agent sets off to a new photo.
 */
export function tick(a, dt, now, rects, taken, rnd = Math.random) {
  stepSpring(a, a.tx, a.ty, dt);
  if (a.mode === "move") {
    const near = Math.hypot(a.tx - a.x, a.ty - a.y) < 8 && Math.hypot(a.vx, a.vy) < 40;
    if (near) { a.mode = "rest"; a.until = now + 1.3 + rnd() * 1.6; a.task = TASKS[(a.ti = (a.ti + 1) % TASKS.length)]; }
    return false;
  }
  if (a.mode === "wait" || (a.mode === "rest" && now >= a.until)) {
    const free = rects.map((r, i) => i).filter((i) => rects[i].w > 0 && i !== a.photo && !taken.has(i));
    if (!free.length) { a.until = now + 0.5; return false; }
    const i = free[Math.floor(rnd() * free.length)], r = rects[i];
    a.photo = i; a.mode = "move";
    a.tx = r.x + r.w * (0.25 + rnd() * 0.5);   // somewhere in the middle of the photo, not on its edge
    a.ty = r.y + r.h * (0.25 + rnd() * 0.5);
    return true;
  }
  return false;
}
