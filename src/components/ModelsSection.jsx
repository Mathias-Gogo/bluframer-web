import { useEffect, useRef, useState } from "react";
import "./ModelsSection.css";

// Only a model with a link can be opened. The research models show no details.
const MODELS = [
  { name: "Asha Idia", field: "For creatives", shape: "camera", turn: -0.7, tilt: 0.25, color: "#eaff00", href: "/idia" },
  { name: "Asha Tuareg", field: "Autonomous mobility", shape: "car", turn: -1.05, tilt: 0.2, color: "#39d353" },
  { name: "Asha Askia", field: "Surveillance and defense", shape: "drone", turn: -0.25, tilt: 0.5, color: "#f6b8d0" },
];

// A slowly turning object made of dots, from the files in public/points/.
function DotObject({ shape, turn, tilt, color }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    const ctx = el.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let pts = null, w = 0, h = 0, raf = 0, visible = false, live = true;

    const draw = (now) => {
      if (!pts) return;
      const yaw = turn + (still ? 0 : Math.sin(now / 2600) * 0.45);
      const cos = Math.cos(yaw), sin = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
      const size = Math.min(w / 2.5, h / 2.1);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      for (let j = 0; j < pts.length; j += 3) {
        const back = pts[j + 2] * cos - pts[j] * sin;
        ctx.globalAlpha = Math.min(1, Math.max(0.3, 0.65 + (pts[j + 1] * st + back * ct) * 0.5));
        const x = w / 2 + (pts[j] * cos + pts[j + 2] * sin) * size;
        const y = h / 2 - (pts[j + 1] * ct - back * st) * size;
        ctx.fillRect(x, y, 1.4, 1.4);
      }
    };

    const loop = (now) => { draw(now); raf = requestAnimationFrame(loop); };
    const run = () => {
      cancelAnimationFrame(raf);
      if (visible && !still) raf = requestAnimationFrame(loop);
      else draw(0);
    };

    const resize = new ResizeObserver(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = el.clientWidth; h = el.clientHeight;
      el.width = w * dpr; el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(0);
    });
    resize.observe(el);
    const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
    watch.observe(el);

    fetch(`/points/${shape}.bin`)
      .then((res) => { if (!res.ok) throw new Error(`Missing shape: ${shape}`); return res.arrayBuffer(); })
      .then((buf) => {
        if (!live) return;
        pts = Float32Array.from(new Int16Array(buf), (v) => v / 32767);
        run();
      })
      .catch((e) => console.error(e));

    return () => { live = false; cancelAnimationFrame(raf); resize.disconnect(); watch.disconnect(); };
  }, [shape, turn, tilt, color]);

  return <canvas className="models__object" ref={ref} aria-hidden="true" />;
}

export default function ModelsSection() {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  // fade the gradient and the panel in the first time the section is reached
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setShown(true); watch.disconnect(); }
    }, { threshold: 0.15 });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);

  return (
    <section className={`models${shown ? " models--in" : ""}`} id="models" ref={ref}>
      <div className="models__panel">
        <p className="models__label">Our Models</p>
        <h2>Building the future for computer vision</h2>
        <ul>
          {MODELS.map((m) => {
            const Card = m.href ? "a" : "div";
            return (
              <li key={m.name}>
                <Card className="models__card" href={m.href}>
                  <h3>{m.name}</h3>
                  <p>{m.field}</p>
                  <DotObject shape={m.shape} turn={m.turn} tilt={m.tilt} color={m.color} />
                  <span>{m.href ? "Explore Idia →" : "In research"}</span>
                </Card>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
