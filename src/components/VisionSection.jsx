import { useEffect, useRef } from "react";
import "./VisionSection.css";

const TEXT = "We are building the leading model for image processing and computer vision in Africa.";
const IVORY = "#f7f7f3";
// the order the objects appear in, each with its light colour and [turn, tilt]
const SHAPES = [
  { name: "drone", color: "#f6b8d0", view: [-0.25, 0.5] },
  { name: "car", color: "#39d353", view: [-1.05, 0.2] },
  { name: "camera", color: "#eaff00", view: [-0.7, 0.25] },
  { name: "head", color: IVORY, view: [-0.8, 0] },
];
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => v * v * (3 - 2 * v);

const load = async (name) => {
  const res = await fetch(`/points/${name}.bin`);
  if (!res.ok) throw new Error(`Missing shape: ${name}`);
  return Float32Array.from(new Int16Array(await res.arrayBuffer()), (v) => v / 32767);
};

export default function VisionSection() {
  const section = useRef(null);
  const target = useRef(null); // the objects, bottom right
  const flight = useRef(null); // full screen layer for the dots travelling from the hero

  useEffect(() => {
    const root = section.current, box = target.current, air = flight.current;
    const ctx = box.getContext("2d"), sky = air.getContext("2d");
    const words = root.querySelectorAll(".vision__word");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let shapes = [], raf = 0, live = true;

    const sizeTo = (el, c, w, h) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const r = root.getBoundingClientRect();
      const vh = window.innerHeight, vw = document.documentElement.clientWidth;
      const hero = document.querySelector(".ph__dots");
      // p: the trip down from the hero. q: the scroll through this section.
      const p = still ? 1 : clamp(1 - r.top / vh);
      const q = clamp(-r.top / Math.max(1, r.height - vh));
      if (hero) hero.style.opacity = 1 - clamp(p * 5);
      if (r.top > vh || r.bottom < 0 || !shapes.length) {
        sizeTo(air, sky, vw, vh);
        return;
      }

      // words light up one after another
      const lit = still ? words.length : clamp((p - 0.5) * 0.6 + q * 1.7) * words.length;
      words.forEach((word, i) => { word.style.opacity = 0.14 + 0.86 * clamp(lit - i); });

      // which object we are on, and how far into the change to the next one
      const pos = q * SHAPES.length;
      const at = Math.min(SHAPES.length - 1, Math.floor(pos));
      const next = Math.min(SHAPES.length - 1, at + 1);
      const m = clamp((pos - at - 0.6) / 0.4);
      const a = shapes[at], b = shapes[next];

      const w = box.clientWidth, h = box.clientHeight;
      const count = vw < 700 ? 3500 : 8000;
      const size = Math.min(w / 2.7, h / 2.2);
      const swing = still ? 0 : Math.sin(now / 2600) * 0.3;

      // where dot i belongs in the current object, inside the bottom-right box
      const place = (i) => {
        const j = Math.floor((i * a.length) / 3 / count) * 3;
        const k = Math.floor((i * b.length) / 3 / count) * 3;
        const d = (i * 0.618034) % 1;
        const e = ease(clamp(m * 1.6 - d * 0.6));
        const burst = Math.sin(e * Math.PI) * 0.3;
        const x = a[j] + (b[k] - a[j]) * e + Math.sin(i * 12.9) * burst;
        const y = a[j + 1] + (b[k + 1] - a[j + 1]) * e + Math.sin(i * 78.2) * burst;
        const z = a[j + 2] + (b[k + 2] - a[j + 2]) * e + Math.sin(i * 37.7) * burst;
        const yaw = SHAPES[at].view[0] + (SHAPES[next].view[0] - SHAPES[at].view[0]) * ease(m) + swing;
        const tilt = SHAPES[at].view[1] + (SHAPES[next].view[1] - SHAPES[at].view[1]) * ease(m);
        const back = z * Math.cos(yaw) - x * Math.sin(yaw);
        return [
          w / 2 + (x * Math.cos(yaw) + z * Math.sin(yaw)) * size,
          h / 2 - (y * Math.cos(tilt) - back * Math.sin(tilt)) * size,
          y * Math.sin(tilt) + back * Math.cos(tilt), // depth
        ];
      };

      sizeTo(box, ctx, w, h);
      const from = hero?.dots;
      if (p >= 1 || !from?.length) {
        sizeTo(air, sky, vw, vh);
        if (p < 1) return;
        ctx.fillStyle = m < 0.5 ? SHAPES[at].color : SHAPES[next].color;
        for (let i = 0; i < count; i++) {
          const [x, y, depth] = place(i);
          ctx.globalAlpha = Math.min(1, Math.max(0.3, 0.65 + depth * 0.5));
          ctx.fillRect(x, y, 1.5, 1.5);
        }
        return;
      }

      // on the way down: the hero's dots gather, then settle into the first object
      sizeTo(air, sky, vw, vh);
      if (p <= 0) return;
      const start = hero.getBoundingClientRect(), end = box.getBoundingClientRect();
      const total = from.length / 3;
      for (let i = 0; i < count; i++) {
        const s = Math.floor((i * total) / count) * 3;
        const d = (i * 0.754877) % 1;
        const t = ease(clamp(p * 1.35 - d * 0.35));
        const [tx, ty] = place(i);
        const x0 = start.left + from[s], y0 = start.top + from[s + 1];
        // a curve through one gathering point in the middle of the screen
        const gx = vw * 0.5 + Math.sin(i * 12.9) * 70, gy = vh * 0.55 + Math.sin(i * 78.2) * 70;
        const u = 1 - t;
        const x = u * u * x0 + 2 * u * t * gx + t * t * (end.left + tx);
        const y = u * u * y0 + 2 * u * t * gy + t * t * (end.top + ty);
        // hero colours over the light page, light colours once over the dark section
        sky.fillStyle = y > r.top ? SHAPES[0].color : from[s + 2];
        sky.fillRect(x, y, 1.5, 1.5);
      }
    };

    Promise.all(SHAPES.map((s) => load(s.name))).then((loaded) => {
      if (!live) return;
      shapes = loaded;
    }).catch((e) => console.error(e));
    raf = requestAnimationFrame(frame);

    return () => { live = false; cancelAnimationFrame(raf); };
  }, []);

  return (
    <section className="vision" id="vision" ref={section}>
      <div className="vision__stick">
        <p className="vision__label">Our Vision</p>
        <h2 aria-label={TEXT}>
          {TEXT.split(" ").map((word, i) => (
            <span aria-hidden="true" key={i}><span className="vision__word">{word}</span>{" "}</span>
          ))}
        </h2>
        <canvas className="vision__objects" ref={target} aria-hidden="true" />
      </div>
      <canvas className="vision__flight" ref={flight} aria-hidden="true" />
    </section>
  );
}
