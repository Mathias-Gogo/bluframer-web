import { useEffect, useRef } from "react";
import "./ParticleHero.css";

// Add a shape: drop its file in public/points/ and list its name here.
const SHAPES = ["head", "robot", "glasses", "drone", "camera", "car"];
// How each shape is seen: [turn, tilt]. Turn 0 is straight on, -1.57 is side profile. Tilt looks down on it.
const VIEW = { head: [-0.8, 0], robot: [-0.55, 0], glasses: [-0.45, 0], drone: [-0.25, 0.5], camera: [-0.7, 0.25], car: [-1.05, 0.2] };
// Each shape has its own colour from the brand guide; the dots blend into it as they take that shape.
const COLOR = { head: [113, 56, 212], robot: [242, 43, 43], glasses: [255, 63, 164], drone: [255, 121, 0], camera: [139, 107, 74], car: [30, 158, 62] };
const HOLD = 4200; // ms the three shapes stay
const MORPH = 2600; // ms for the change to sweep across all three

const LOGO = "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1797928517/Black_-text_uz4ov6.svg";

// A point file is a flat list of x, y, z as 16-bit integers.
const load = async (name) => {
  const res = await fetch(`/points/${name}.bin`);
  if (!res.ok) throw new Error(`Missing shape: ${name}`);
  return Float32Array.from(new Int16Array(await res.arrayBuffer()), (v) => v / 32767);
};

// How much to shrink a shape so it never gets wider than its own space at any angle it turns to.
const fit = (pts, turn) => {
  let widest = 1;
  for (let o = -0.4; o <= 0.41; o += 0.1) {
    const cos = Math.cos(turn + o), sin = Math.sin(turn + o);
    for (let j = 0; j < pts.length; j += 3) widest = Math.max(widest, Math.abs(pts[j] * cos + pts[j + 2] * sin));
  }
  return 1 / widest;
};

export default function ParticleHero() {
  const canvas = useRef(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let shapes = [], fits = [], raf = 0, live = true, w = 0, h = 0, t0 = 0;

    const draw = (now) => {
      if (!shapes.length) return;
      t0 ||= now;
      const t = still ? 0 : now - t0;
      const step = Math.floor(t / (HOLD + MORPH));
      const m = Math.max(0, ((t % (HOLD + MORPH)) - HOLD) / MORPH);
      const narrow = w < 640;
      const skip = narrow ? 2 : 1; // fewer dots on phones

      // three places: [centre x, centre y, size]. Phones get one up front and two below.
      const u = Math.min(w / 7, h * 0.42);
      const slots = narrow
        ? [[w * 0.25, h * 0.75, w * 0.19], [w * 0.5, h * 0.3, Math.min(w * 0.3, h * 0.3)], [w * 0.75, h * 0.75, w * 0.19]]
        : [[w / 2 - u * 2.4, h * 0.54, u * 0.86], [w / 2, h * 0.5, u * 1.12], [w / 2 + u * 2.4, h * 0.54, u * 0.86]];

      ctx.clearRect(0, 0, w, h);
      const seen = []; // x, y, colour of every third dot
      slots.forEach(([cx, cy, size], s) => {
        const nameA = SHAPES[(step + s) % SHAPES.length];
        const nameB = SHAPES[(step + s + 1) % SHAPES.length];
        const a = shapes[SHAPES.indexOf(nameA)];
        const b = shapes[SHAPES.indexOf(nameB)];
        // one wave crosses the three from left to right, overlapping so it reads as a single movement
        const local = Math.min(1, Math.max(0, m * 1.5 - s * 0.25));
        const k = local * local * (3 - 2 * local);
        const fa = fits[SHAPES.indexOf(nameA)], fb = fits[SHAPES.indexOf(nameB)];
        const scale = size * (fa + (fb - fa) * k);
        const [ya, ta] = VIEW[nameA], [yb, tb] = VIEW[nameB];
        const yaw = ya + (yb - ya) * k + Math.sin(t / 3200 + s * 0.9) * 0.4;
        const tilt = ta + (tb - ta) * k;
        ctx.fillStyle = `rgb(${COLOR[nameA].map((c, n) => Math.round(c + (COLOR[nameB][n] - c) * k))})`;
        const cos = Math.cos(yaw), sin = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);

        const na = a.length / 3, nb = b.length / 3;
        for (let i = 0, n = Math.max(na, nb); i < n; i += skip) {
          const j = Math.floor((i * na) / n) * 3; // this dot in the old shape
          const q = Math.floor((i * nb) / n) * 3; // and in the new one
          // each dot leaves at a slightly different moment, and streams sideways on the way
          const d = (i * 0.618034) % 1;
          const p = Math.min(1, Math.max(0, local * 1.6 - d * 0.6));
          const e = p * p * (3 - 2 * p);
          const flow = Math.sin(e * Math.PI);
          const x = a[j] + (b[q] - a[j]) * e + Math.sin(a[j + 1] * 4 + t / 500) * flow * 0.2;
          const y = a[j + 1] + (b[q + 1] - a[j + 1]) * e + Math.sin(a[j] * 5 + t / 600) * flow * 0.2;
          const z = a[j + 2] + (b[q + 2] - a[j + 2]) * e + Math.sin(i * 37.7) * flow * 0.25;
          const back = z * cos - x * sin;
          const depth = y * st + back * ct;
          const up = y * ct - back * st;
          const sx = cx + (x * cos + z * sin) * scale + flow * d * size * 0.35;
          ctx.globalAlpha = Math.min(0.95, Math.max(0.35, 0.65 + depth * 0.5));
          const r = 1.2 + Math.max(0, depth) * 0.6; // colour needs a slightly bigger dot than black
          ctx.fillRect(sx, cy - up * scale, r, r);
          if (i % (3 * skip) === 0) seen.push(sx, cy - up * scale, ctx.fillStyle);
        }
      });
      el.dots = seen;
    };

    const loop = (now) => { draw(now); raf = requestAnimationFrame(loop); };

    const resize = new ResizeObserver(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = el.clientWidth; h = el.clientHeight;
      el.width = w * dpr; el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (still) draw(0);
    });
    resize.observe(el);

    Promise.all(SHAPES.map(load)).then((s) => {
      if (!live) return;
      shapes = s;
      fits = s.map((pts, i) => fit(pts, VIEW[SHAPES[i]][0]));
      if (still) draw(0); else raf = requestAnimationFrame(loop);
    }).catch((e) => console.error(e));

    return () => { live = false; cancelAnimationFrame(raf); resize.disconnect(); };
  }, []);

  return (
    <main className="ph">
      <header className="ph__nav">
        <a href="/" aria-label="Asha home"><img className="ph__logo" src={LOGO} alt="Asha" /></a>
      </header>
      <canvas className="ph__dots" ref={canvas} aria-hidden="true" />
      <div className="ph__copy">
        <h1>Helping computers<br />understand the <em>real world.</em></h1>
        <p>Asha Technologies is an AI research company working on computer vision.</p>
        <a className="ph__cta" href="/idia">See Asha for photographers</a>
      </div>
    </main>
  );
}
