import { useEffect, useRef } from "react";
import Cursor from "./Cursor";
import { placeCursor } from "../lib/cursor";
import {
  SLIDERS, PHASES, AGENTS, THUMB_COUNT, valuesAt, splitAt, thumbGrade, gradedCount, runState,
  cursorPose, phaseIndex, flight, between, clamp01, developAt, TARGET,
} from "../lib/timeline";
import { batchSrc } from "../content";
import "./EditorDemo.css";

const lerp = (a, b, t) => a + (b - a) * t;
const phone = () => window.matchMedia("(max-width: 720px)").matches;

/* The editor, pinned to the screen while you scroll.
   One number (how far you have scrolled through the section) decides everything on screen: see lib/timeline.js.
   This component only measures the page and draws that number. */
export default function EditorDemo({ demo }) {
  const root = useRef(null);
  const batch = batchSrc(demo.hero);

  useEffect(() => {
    const sec = root.current, $ = (q) => sec.querySelector(q), $$ = (q) => [...sec.querySelectorAll(q)];
    const stage = $(".ed__stage"), win_ = $(".edw"), viewer = $(".edv"), frame = $(".edv__frame");
    const after = $(".edv__after"), line = $(".edv__line");
    const tagL = $(".edv__tag--l"), tagR = $(".edv__tag--r"), run = $(".edf__run"), count = $(".edf__count");
    const thumbs = $$(".edth"), curEls = $$(".cur"), flyImgs = $$(".fly img");
    const sliders = SLIDERS.map((s) => { const el = $(`.sl[data-k="${s.key}"]`); return { key: s.key, v: el.querySelector(".sl__v"), f: el.querySelector(".sl__f"), h: el.querySelector(".sl__h"), t: el.querySelector(".sl__t") }; });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const target = TARGET;
    let L = null, raf = 0, ar = demo.ar || 1.5;
    let flightSettled = false, paintedOnce = false;

    /* ---- sizes: fit the photo into the viewer, then measure where everything is (relative to the window) ---- */
    const layout = () => {
      const cs = getComputedStyle(viewer), padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), padT = parseFloat(cs.paddingTop), padB = parseFloat(cs.paddingBottom);
      const aw = viewer.clientWidth - padX, ah = viewer.clientHeight - padT - padB;
      const w = Math.min(aw, ah * ar), h = w / ar;
      frame.style.width = `${w}px`; frame.style.height = `${h}px`;
      const o = win_.getBoundingClientRect(), mid = (r) => ({ x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 });
      L = {
        w: o.width, h: o.height, run: mid($(".edf__run").getBoundingClientRect()), photo: mid(frame.getBoundingClientRect()),
        thumbs: thumbs.map((t) => mid(t.getBoundingClientRect())),
        sliders: Object.fromEntries(sliders.map((s) => { const r = s.t.getBoundingClientRect(); return [s.key, { x0: r.left - o.left, w: r.width, y: r.top - o.top + r.height / 2 }]; })),
      };
    };

    // turns "the Exposure slider" into a pixel position, for lib/timeline's cursorPose()
    const resolve = (stop, p) => {
      const t = stop.target;
      if (t.type === "origin") return { x: L.w * 0.94, y: -40 };
      if (t.type === "exit") return { x: L.w * 0.78, y: L.h + 60 };
      if (t.type === "run") return L.run;
      if (t.type === "photo") return { x: L.photo.x + 10, y: L.photo.y + 10 };
      if (t.type === "thumb") return L.thumbs[t.k];
      const s = L.sliders[t.key], v = valuesAt(p, target)[t.key];
      return { x: s.x0 + (0.5 + v / 200) * s.w, y: s.y };
    };

    /* ---- draw the editor for scroll position p ---- */
    const paint = (p) => {
      const ph = phaseIndex(p);
      if (stage.dataset.phase !== String(ph)) stage.dataset.phase = String(ph);

      const v = valuesAt(p, target);
      for (const s of sliders) {
        const x = v[s.key], pct = 50 + x / 2;
        s.h.style.left = `${pct}%`;
        s.f.style.left = `${Math.min(50, pct)}%`; s.f.style.width = `${Math.abs(x) / 2}%`;
        s.v.textContent = Math.round(x) > 0 ? `+${Math.round(x)}` : String(Math.round(x));
      }

      const sp = splitAt(p);
      after.style.clipPath = `inset(0 ${((1 - sp) * 100).toFixed(2)}% 0 0)`;
      after.style.opacity = developAt(p).toFixed(3); // the edit builds up as the sliders move
      line.style.left = `${(sp * 100).toFixed(2)}%`;
      line.style.opacity = sp > 0.004 && sp < 0.996 ? "1" : "0";
      tagL.style.opacity = sp > 0.14 ? "1" : "0"; tagR.style.opacity = sp < 0.86 ? "1" : "0";

      thumbs.forEach((t, k) => {
        const g = thumbGrade(k, p);
        t.style.setProperty("--g", g.toFixed(3));
        t.classList.toggle("is-done", g >= 0.999);
      });
      const rs = runState(p);
      if (sec.dataset.run !== rs) {
        sec.dataset.run = rs;
        run.textContent = rs === "done" ? "Run auto again" : "Run Asha";
      }
      const n = gradedCount(p);
      count.textContent = p < 0.27 ? `${THUMB_COUNT} pictures` : `${n} of ${THUMB_COUNT} graded`;

      AGENTS.forEach((a, i) => placeCursor(curEls[i], reduce ? { x: 0, y: 0, opacity: 0 } : cursorPose(a, p, resolve)));
    };

    /* ---- the pictures coming down from the hero ---- */
    const fliers = [0, 1, 2, 3, 4, 5].map((k) => ({
      k, hero: document.querySelector(`.hp[data-fly="${k}"]`), to: k === 0 ? frame : thumbs[k], img: flyImgs[k],
    }));
    // the open photo lands in the big viewer, and its small thumbnail in the filmstrip appears with it
    const land = (f, on) => { if (f.k === 0) { viewer.classList.toggle("is-in", on); thumbs[0].classList.toggle("is-in", on); } else f.to.classList.toggle("is-in", on); };
    const fly = (s, secTop, vh, pinLen) => {
      for (const f of fliers) {
        if (!f.hero) { land(f, s > secTop); continue; }
        const a = f.hero.getBoundingClientRect(), b = f.to.getBoundingClientRect();
        const t = reduce ? 1 : flight(s, f.k, secTop, vh, pinLen);
        if (a.width === 0 || b.width === 0) { land(f, t >= 1); continue; } // e.g. a picture that is hidden on phones
        if (t <= 0) { f.hero.style.visibility = ""; f.img.parentNode.hidden = true; land(f, false); }
        else if (t < 1) {
          const r = between(a, b, t, vh * 0.05), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          const rot = parseFloat(f.hero.dataset[phone() ? "mr" : "r"]) || 0, st = f.img.parentNode.style;
          const hi = f.hero.querySelector("img");
          if (f.img.src !== hi.src) f.img.src = hi.src;
          f.img.style.filter = hi.style.filter;
          f.hero.style.visibility = "hidden"; f.img.parentNode.hidden = false; land(f, false);
          st.width = `${r.width}px`; st.height = `${r.height}px`; st.transform = `translate3d(${r.left}px, ${r.top}px, 0) rotate(${lerp(rot, 0, e)}deg)`;
          st.borderRadius = `${lerp(14, f.k === 0 ? 6 : 8, e)}px`;
        } else { f.hero.style.visibility = "hidden"; f.img.parentNode.hidden = true; land(f, true); }
      }
    };

    /* ---- every scroll: one frame ---- */
    const frameNow = () => {
      raf = 0;
      if (!L) return;
      const s = window.scrollY, vh = window.innerHeight, secTop = sec.getBoundingClientRect().top + s, pinLen = Math.max(1, sec.offsetHeight - vh);
      // The pictures finish landing early in the section. After that nothing needs doing, but if someone jumps straight
      // past it (an anchor link, or a reload halfway down) it still has to be put in its final state once.
      if (s < secTop + pinLen * 0.4) { fly(s, secTop, vh, pinLen); flightSettled = false; }
      else if (!flightSettled) { fly(s, secTop, vh, pinLen); flightSettled = true; }
      const near = s > secTop - vh * 1.1 && s < secTop + pinLen + vh * 0.3;
      if (near || !paintedOnce) { paint(reduce ? 0.99 : clamp01((s - secTop) / pinLen)); paintedOnce = true; }
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(frameNow); };

    const init = () => { layout(); if (reduce) sec.classList.add("is-static"); schedule(); if (reduce) stage.dataset.phase = "1"; };
    init();
    const ro = new ResizeObserver(() => { layout(); schedule(); });
    ro.observe(win_); ro.observe(sec);
    document.fonts?.ready.then(() => { layout(); schedule(); });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule);
      fliers.forEach((f) => { if (f.hero) f.hero.style.visibility = ""; });
    };
  }, [demo]);

  return (
    <section className="ed" id="editor" ref={root} data-run="idle">
      <div className="ed__stage" data-phase="0">
        <header className="ed__head">
          {PHASES.map((ph, i) => (
            <div className="ed__ph" data-i={i} key={ph.id}>
              <h2>{ph.title}</h2>
              <p>{ph.note}</p>
            </div>
          ))}
        </header>

        <div className="edw" role="img" aria-label="Asha's agents editing a batch of RAW photos in the editor: they open the picture, move the exposure, contrast, highlights and shadows sliders, and the before and after line sweeps across the photo.">
          <div className="edw__in" aria-hidden="true">
            <div className="edw__bar">
              <span className="edw__back">&lsaquo; Desk</span>
              <span className="edw__acts"><i>Download</i><i className="is-solid">Save to desk</i></span>
            </div>

            <div className="edw__main">
              <div className="edv">
                <div className="edv__seg"><i>After</i><i>Before</i><i className="on">Split</i></div>
                <div className="edv__drop"><span>Drop your pictures here</span></div>
                <div className="edv__frame">
                  <img className="edv__before" src={demo.before} alt="" draggable={false} style={{ filter: demo.beforeFx || undefined }} />
                  <img className="edv__after" src={demo.after} alt="" draggable={false} style={{ filter: demo.afterFx || undefined }} />
                  <i className="edv__line"><b /></i>
                  <span className="edv__tag edv__tag--l">After</span>
                  <span className="edv__tag edv__tag--r">Before</span>
                  <span className="edv__pill"><u />Asha is looking at your picture</span>
                </div>
              </div>

              <aside className="edp">
                <div className="edp__looks"><i className="on">Original</i><i>Film</i><i>Fade</i><i>Warm</i><i>B&amp;W</i></div>
                {["Light", "Color"].map((sec) => (
                  <div className="edp__sec" key={sec}>
                    <h4>{sec}</h4>
                    {SLIDERS.filter((s) => s.section === sec).map((s) => (
                      <div className="sl" data-k={s.key} key={s.key}>
                        <span className="sl__n">{s.label}</span>
                        <b className="sl__v">0</b>
                        <div className="sl__t"><i className="sl__f" /><u className="sl__h" /></div>
                      </div>
                    ))}
                  </div>
                ))}
              </aside>
            </div>

            <div className="edf">
              <div className="edf__strip">
                {batch.map((s, k) => (
                  <div className="edth" data-k={k} key={k}>
                    <img src={s} alt="" draggable={false} />
                    <svg className="edth__ck" viewBox="0 0 16 16"><path d="m4 8.4 2.6 2.6L12 5.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </div>
                ))}
              </div>
              <span className="edf__count">{THUMB_COUNT} pictures</span>
              <span className="edf__run">Run Asha</span>
            </div>
          </div>

          <div className="edw__cursors">
            {AGENTS.map((a) => <Cursor key={a.id} name={a.name} color={a.color} />)}
          </div>
        </div>
      </div>

      {/* the pictures that travel down from the hero. They live on the screen, not in the section. */}
      <div className="fly" aria-hidden="true">
        {batch.map((s, k) => <span key={k} hidden><img src={s} alt="" draggable={false} /></span>)}
      </div>
    </section>
  );
}
