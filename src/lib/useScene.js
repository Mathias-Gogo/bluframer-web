import { useEffect, useRef, useState } from "react";
import { createLoop } from "./loop";

/* Plays a looping scene while it is on screen, and starts it from the beginning each time it comes back into view.
   With reduced motion it just shows one finished scene (`still`). Returns [ref for the scene's box, current step]. */
export function useScene(durations, still = 0) {
  const ref = useRef(null);
  const [step, setStep] = useState(() => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? still : 0));

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const loop = createLoop(durations, setStep);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) loop.start(); else { loop.stop(); loop.reset(); } }, { threshold: 0.45 });
    io.observe(ref.current);
    return () => { io.disconnect(); loop.stop(); };
  }, [durations]);

  return [ref, step];
}

/* Slides a cursor onto whichever element matches `selector` (looked up inside the scene) whenever the step changes. */
export function useGlide(sceneRef, cursorRef, selector) {
  useEffect(() => {
    const scene = sceneRef.current, cur = cursorRef.current;
    if (!scene || !cur) return;
    const target = selector ? scene.querySelector(selector) : null;
    if (!target) { cur.style.opacity = "0"; return; }
    const s = scene.getBoundingClientRect(), t = target.getBoundingClientRect();
    cur.style.transform = `translate3d(${t.left - s.left + t.width * 0.55}px, ${t.top - s.top + t.height * 0.6}px, 0)`;
    cur.style.opacity = "1";
  }, [sceneRef, cursorRef, selector]);
}
