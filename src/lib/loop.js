/* Steps through a list of scenes on a timer, looping forever. Used by the two small feature animations
 * (protected gallery, inbox): the page shows scene `i`, waits `durations[i]` milliseconds, shows the next one.
 * The timer functions can be swapped, which is what lets this be tested without waiting. */
export function createLoop(durations, onStep, { setT = setTimeout, clearT = clearTimeout } = {}) {
  let i = 0, id = 0, running = false;
  const go = () => {
    onStep(i);
    id = setT(() => { i = (i + 1) % durations.length; if (running) go(); }, durations[i]);
  };
  return {
    start() { if (running) return; running = true; go(); },
    stop() { running = false; clearT(id); },
    /** Back to the first scene (used when the animation scrolls out of view, so it begins from the start next time). */
    reset() { i = 0; onStep(0); },
    get step() { return i; },
  };
}
