import { useEffect, useRef } from "react";
import Cursor from "./Cursor";
import { placeCursor } from "../lib/cursor";
import { heroCards, APP_URL } from "../content";
import { makeAgent, tick } from "../lib/agents";
import "./Hero.css";

const AGENTS = [["Asha", "violet"], ["Agent 2", "blue"], ["Agent 3", "orange"]];
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/* The first screen: photos spread around the headline, with agent cursors drifting between them.
   The cursors do nothing useful here. They are only meant to show that agents are at work. */
export default function Hero({ demoSrc, demoFx, leadRatio }) {
  const root = useRef(null);
  const cursors = useRef([]);

  useEffect(() => {
    const el = root.current;
    const photos = [...el.querySelectorAll(".hp")];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const agents = AGENTS.map(([name, color], i) => makeAgent(i, name, color));
    let rects = [], raf = 0, last = 0, now = 0, running = false, onScreen = true;
    let occupied = photos.map(() => null);

    const measure = () => {
      const f = el.getBoundingClientRect();
      rects = photos.map((p) => { const r = p.getBoundingClientRect(); return { x: r.left - f.left, y: r.top - f.top, w: r.width, h: r.height }; });
    };

    const outline = () => {
      const next = photos.map(() => null);
      for (const a of agents) if (a.photo >= 0 && a.mode === "rest") next[a.photo] = a.color;
      next.forEach((c, i) => {
        if (c === occupied[i]) return;
        occupied[i] = c;
        photos[i].classList.toggle("on", !!c);
        if (c) photos[i].style.setProperty("--ac", `var(--${c})`);
      });
    };

    const draw = () => {
      agents.forEach((a, i) => placeCursor(cursors.current[i], { x: a.x, y: a.y, opacity: 1, label: a.mode === "rest" ? a.task : "" }));
      outline();
    };

    // start each agent already resting on a different photo, so the page never opens with cursors flying in from nowhere
    const seat = () => {
      const visible = rects.map((r, i) => i).filter((i) => rects[i].w > 0);
      agents.forEach((a, i) => {
        const idx = visible[(i * 3 + 1) % Math.max(1, visible.length)];
        const r = rects[idx];
        if (!r) return;
        a.photo = idx; a.x = a.tx = r.x + r.w * (0.4 + 0.1 * i); a.y = a.ty = r.y + r.h * 0.5;
        a.vx = a.vy = 0; a.mode = "rest"; a.until = 0.6 + i * 1.1;
      });
    };

    const frame = (t) => {
      raf = 0;
      if (!running) return;
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t; now += dt;
      for (const a of agents) {
        const taken = new Set(agents.filter((o) => o !== a && o.photo >= 0).map((o) => o.photo));
        tick(a, dt, now, rects, taken);
      }
      draw();
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (reduce || running || !onScreen || document.hidden) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); };
    const stop = () => { running = false; cancelAnimationFrame(raf); raf = 0; };

    measure(); seat(); draw();

    // fade the cursors, the spare photos and the words as the page scrolls away
    const onScroll = () => el.style.setProperty("--out", clamp01(window.scrollY / (window.innerHeight * 0.45)).toFixed(3));
    onScroll();

    const ro = new ResizeObserver(() => { measure(); if (reduce) { seat(); draw(); } });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; onScreen ? start() : stop(); }, { threshold: 0.05 });
    io.observe(el);
    const onVis = () => (document.hidden ? stop() : start());
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    start();
    return () => {
      stop(); ro.disconnect(); io.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <section className="hero" id="top" ref={root}>
      <div className="hero__field" aria-hidden="true">
        {heroCards.map((c) => {
          const style = { "--x": `${c.x}%`, "--y": `${c.y}%`, "--w": `${c.w}vw`, "--ratio": c.id === "lead" ? leadRatio : c.ratio, "--r": `${c.r}deg` };
          if (c.m) Object.assign(style, { "--mx": `${c.m.x}%`, "--my": `${c.m.y}%`, "--mw": `${c.m.w}vw`, "--mratio": c.id === "lead" ? leadRatio : c.m.ratio, "--mr": `${c.m.r}deg` });
          return (
            <div key={c.id} className="hp" data-id={c.id} data-fly={c.fly ?? ""} data-r={c.r} data-mr={c.m ? c.m.r : c.r} data-phone={c.m ? "" : undefined} style={style}>
              <div className="hp__in"><img src={c.id === "lead" ? demoSrc : c.src} alt="" draggable={false} decoding="async" style={c.id === "lead" && demoFx ? { filter: demoFx } : undefined} /></div>
            </div>
          );
        })}
        <div className="hero__cursors">
          {AGENTS.map(([name, color], i) => <Cursor key={name} name={name} color={color} ref={(n) => { cursors.current[i] = n; }} />)}
        </div>
      </div>

      <div className="hero__copy">
        <h1>
          <span>Edit pictures</span>{" "}
          <span>faster with AI</span>
        </h1>
        <p>Asha&rsquo;s agents grade a whole batch of RAW photos at once, so you spend your time on the shoot instead of the sliders.</p>
        <a className="btn" href={APP_URL}>Try out Asha</a>
        <small>Free to start. Runs in your browser.</small>
      </div>
    </section>
  );
}
