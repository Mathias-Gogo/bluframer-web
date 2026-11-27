import { useEffect, useRef } from "react";
import Cursor from "./Cursor";
import { placeCursor } from "../lib/cursor";
import { fan, APP_URL } from "../content";
import "./Closer.css";

const Folder = () => (
  <svg viewBox="0 0 96 76" width="64" height="52" aria-hidden="true">
    <path d="M6 14c0-4 3-7 7-7h24l9 10h41c4 0 7 3 7 7v42c0 4-3 7-7 7H13c-4 0-7-3-7-7V14Z" fill="#2fa8f0" />
    <path d="M6 28c0-4 3-7 7-7h70c4 0 7 3 7 7v37c0 4-3 7-7 7H13c-4 0-7-3-7-7V28Z" fill="#4fc2ff" />
  </svg>
);

/* Two drifting bands of dust, one blue and one orange. Drawn on a canvas, only while it is on screen. */
function useDust(canvasRef) {
  useEffect(() => {
    const cv = canvasRef.current, ctx = cv.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, raf = 0, on = false, t0 = performance.now(), bands = [];
    const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 2;

    const build = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1), r = cv.getBoundingClientRect();
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = W < 720 ? 3200 : 7000;
      // a curve per band: start, two control points, end (as fractions of the box)
      const defs = [
        { c: "47,107,255", p: [[-0.05, 0.92], [0.18, 0.7], [0.3, 0.34], [0.5, 0.2]] },
        { c: "255,106,61", p: [[1.05, 0.2], [0.82, 0.32], [0.7, 0.66], [0.5, 0.78]] },
      ];
      bands = defs.map((d) => {
        const pts = [];
        for (let i = 0; i < n; i++) {
          const t = rnd(), u = 1 - t;
          const x = u * u * u * d.p[0][0] + 3 * u * u * t * d.p[1][0] + 3 * u * t * t * d.p[2][0] + t * t * t * d.p[3][0];
          const y = u * u * u * d.p[0][1] + 3 * u * u * t * d.p[1][1] + 3 * u * t * t * d.p[2][1] + t * t * t * d.p[3][1];
          const spread = (0.035 + 0.075 * Math.sin(Math.PI * t)) * Math.min(W, 1200);
          pts.push({ x: x * W + gauss() * spread, y: y * H + gauss() * spread * 0.9, a: 0.18 + rnd() * 0.5, ph: rnd() * 6.28, amp: 3 + rnd() * 9, sp: 0.15 + rnd() * 0.35 });
        }
        return { c: d.c, pts };
      });
    };

    const draw = (t) => {
      ctx.clearRect(0, 0, W, H);
      for (const b of bands) {
        for (let k = 0; k < 4; k++) {            // four brightness steps, so there are four fillStyle changes, not thousands
          ctx.fillStyle = `rgba(${b.c},${0.22 + k * 0.2})`;
          ctx.beginPath();
          for (const p of b.pts) {
            if (Math.min(3, Math.floor(((p.a - 0.18) / 0.5) * 4)) !== k) continue;
            const x = p.x + Math.cos(t * p.sp + p.ph) * p.amp, y = p.y + Math.sin(t * p.sp * 0.8 + p.ph) * p.amp;
            ctx.rect(x, y, 1.3, 1.3);
          }
          ctx.fill();
        }
      }
    };
    const loop = (now) => { raf = 0; if (!on) return; draw((now - t0) / 1000); raf = requestAnimationFrame(loop); };

    build(); draw(0);
    const ro = new ResizeObserver(() => { build(); draw((performance.now() - t0) / 1000); });
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting && !reduce; if (on && !raf) raf = requestAnimationFrame(loop); }, { threshold: 0.05 });
    io.observe(cv);
    return () => { on = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [canvasRef]);
}

/* The fan comes alive.
   1. Cards rise and straighten as the pointer nears them (a tap does the same on a phone), so the row "reaches" toward you.
   2. Asha's cursor drifts from card to card, lifting each card while it rests there.
   Each card gets one number, --n (0 = resting, 1 = lifted), eased every frame; the CSS turns it into movement. */
function useFan(sectionRef, fanRef, ashaRef) {
  useEffect(() => {
    const sec = sectionRef.current, row = fanRef.current, asha = ashaRef.current;
    const cards = [...row.querySelectorAll(".fc")];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ORDER = [4, 2, 0, 3, 1];                       // the route Asha takes
    const clamp01 = (v) => Math.min(1, Math.max(0, v));
    const label = (k) => (k === 0 ? "Opening batch" : "Grading");

    let boxes = [], pointer = null, tapUntil = 0, raf = 0, on = false;
    const n = cards.map(() => 0);
    const st = { at: -1, route: 0, phase: "rest", until: 0, done: false };

    // positions come from layout (offset*), not from the moving card, so lifting a card never changes where it is measured
    const measure = () => {
      boxes = cards.map((c) => ({ x: c.offsetLeft, y: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight }));
    };
    const visible = (k) => boxes[k] && boxes[k].w > 0;
    const perch = (k) => ({ x: boxes[k].x + boxes[k].w * 0.62, y: boxes[k].y + boxes[k].h * 0.34 });
    const goTo = (k, text) => { st.at = k; placeCursor(asha, { ...perch(k), opacity: 1, label: text }); };

    const pickNext = (now) => {
      for (let i = 0; i < ORDER.length; i++) {
        st.route = (st.route + 1) % ORDER.length;
        const k = ORDER[st.route];
        if (!visible(k) || k === st.at) continue;
        if (pointer && pointerNear(k, now) > 0.5) continue;   // do not climb onto the card the visitor is pointing at
        return k;
      }
      return st.at;
    };

    const pointerNear = (k, now) => {
      if (!pointer || (pointer.touch && now > tapUntil)) return 0;
      const b = boxes[k];
      if (!b || !b.w) return 0;
      const dx = Math.max(b.x - pointer.x, 0, pointer.x - (b.x + b.w)), dy = Math.max(b.y - pointer.y, 0, pointer.y - (b.y + b.h));
      const reach = Math.max(120, b.w * 0.9);
      const t = clamp01(1 - Math.hypot(dx, dy) / reach);
      return t * t * (3 - 2 * t);
    };

    const step = (now) => {
      raf = 0;
      if (!on) return;
      // Asha: rest on a card, travel to the next, repeat
      if (!reduce && !st.done) {
        if (st.phase === "rest" && now >= st.until) {
          const k = pickNext(now);
          if (k !== st.at) { st.phase = "travel"; st.until = now + 1150; goTo(k, label(k)); }
          else st.until = now + 600;
        } else if (st.phase === "travel" && now >= st.until) {
          st.phase = "rest"; st.until = now + 2600;
          placeCursor(asha, { ...perch(st.at), opacity: 1, label: st.at === 0 ? "Opened" : "Edited this" });
        }
      }
      // cards: ease toward (pointer closeness, or Asha resting on them)
      cards.forEach((c, k) => {
        const resting = !reduce && st.phase === "rest" && st.at === k ? 0.9 : reduce && k === 4 ? 0.9 : 0;
        const goal = Math.max(pointerNear(k, now), resting), v = reduce ? goal : n[k] + (goal - n[k]) * 0.12;
        if (Math.abs(v - n[k]) > 0.0005 || Math.abs(goal - v) > 0.0005) { n[k] = v; c.style.setProperty("--n", v.toFixed(3)); c.classList.toggle("is-up", v > 0.35); }
      });
      raf = requestAnimationFrame(step);
    };
    const start = () => { if (!on) return; if (!raf) raf = requestAnimationFrame(step); };

    const local = (e) => { const r = row.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const onMove = (e) => { if (e.pointerType === "mouse") pointer = { ...local(e), touch: false }; };
    const onDown = (e) => { if (e.pointerType !== "mouse") { pointer = { ...local(e), touch: true }; tapUntil = performance.now() + 1600; } };
    const onLeave = () => { pointer = null; };

    measure();
    // first frame: Asha already sits on the last card, so nothing flies in from the corner
    const first = ORDER.find(visible) ?? 0;
    goTo(first, first === 0 ? "Opened" : "Edited this");
    st.route = ORDER.indexOf(first); st.until = performance.now() + 1800;
    // switch the glide on only after that first placement, or the cursor would slide in from the corner
    const arm = requestAnimationFrame(() => requestAnimationFrame(() => { if (!reduce) asha.classList.add("is-ready"); }));

    const ro = new ResizeObserver(() => { measure(); if (st.at >= 0 && visible(st.at)) placeCursor(asha, { ...perch(st.at), opacity: 1 }); else if (st.at >= 0) { const k = ORDER.find(visible) ?? 0; goTo(k, "Edited this"); } });
    ro.observe(row);
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) { st.until = Math.max(st.until, performance.now() + 400); start(); } }, { threshold: 0.05 });
    io.observe(sec);
    sec.addEventListener("pointermove", onMove);
    sec.addEventListener("pointerdown", onDown);
    sec.addEventListener("pointerleave", onLeave);
    return () => {
      on = false; cancelAnimationFrame(raf); cancelAnimationFrame(arm); ro.disconnect(); io.disconnect();
      sec.removeEventListener("pointermove", onMove); sec.removeEventListener("pointerdown", onDown); sec.removeEventListener("pointerleave", onLeave);
    };
  }, [sectionRef, fanRef, ashaRef]);
}

export default function Closer() {
  const dust = useRef(null), sec = useRef(null), row = useRef(null), asha = useRef(null);
  useDust(dust);
  useFan(sec, row, asha);
  return (
    <section className="cl" id="start" ref={sec}>
      <canvas className="cl__dust" ref={dust} aria-hidden="true" />

      <div className="cl__fan" aria-hidden="true" ref={row}>
        {fan.map((c, i) => (
          <div className="fc" key={i} style={{ "--r": `${c.r}deg`, "--y": `${c.y}px` }}>
            <div className={"fc__thumb" + (c.kind === "folder" ? " is-folder" : "")}>
              {c.kind === "folder" ? <Folder /> : <img src={c.src} alt="" draggable={false} />}
              {c.lock && <span className="fc__lock"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>Locked project</span>}
            </div>
            <b>{c.name}</b>
            <small>{c.meta}</small>
          </div>
        ))}
        <Cursor name="Asha" color="violet" label="Edited this" className="cl__asha" ref={asha} />
      </div>

      <div className="cl__copy">
        <h2>Ready to start editing?</h2>
        <p>Open Asha in your browser, drop in a batch, and let the agents do the first pass.</p>
        <a className="btn" href={APP_URL}>Start Editing</a>
      </div>
    </section>
  );
}