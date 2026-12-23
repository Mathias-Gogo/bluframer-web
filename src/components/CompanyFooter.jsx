import { useEffect, useRef } from "react";
import "./CompanyFooter.css";

const LOGO = "https://res.cloudinary.com/dbrjr5zqp/image/upload/v1797928516/White_-text_arxtru.svg";

// Stored encoded so scrapers can't read the addresses (same as the footer).
const INBOXES = ["ZW5laWthcmVhd2FqaW1hdGhpYXNAZ21haWwuY29t", "ZmluaWFrZW5lQGdtYWlsLmNvbQ=="];
const contact = () => { window.location.href = `mailto:${INBOXES.map((x) => atob(x)).join(",")}?subject=Hello%20Asha`; };

// The outline of the mountain: how tall it stands (0 to 1) at x, where x runs from 0 to 1.
const PEAKS = [ // [position, height, width]
  [0.47, 1, 0.055], [0.535, 0.86, 0.035], [0.61, 0.66, 0.07], [0.41, 0.56, 0.08], [0.5, 0.42, 0.28], [0.24, 0.13, 0.12], [0.77, 0.16, 0.11],
];
const outline = (x) => {
  const top = Math.max(...PEAKS.map(([at, height, width]) => height * Math.exp(-Math.pow(Math.abs(x - at) / width, 1.35))));
  return top * (1 + 0.09 * Math.sin(x * 190) * Math.sin(x * 77)); // ragged edge
};

// Dots that shoot up from the ground, then hold the shape with a slight shimmer.
function Geyser() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    const ctx = el.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dots = [], w = 0, h = 0, raf = 0, start = 0;

    // each dot: where it ends up, when it leaves the ground, and its own rhythm
    const build = () => {
      const count = w < 700 ? 2500 : 6000;
      dots = [];
      while (dots.length < count) {
        const x = Math.random();
        const top = outline(x);
        if (Math.random() > top + 0.08) continue; // more dots where the mountain is tall
        const spray = Math.random() < 0.06;
        const level = spray ? top + Math.random() * 0.16 : top * Math.pow(Math.random(), 0.9);
        dots.push([x, level, Math.random() * 0.9, Math.random() * 6.28, spray ? 0.25 : 0.55]);
      }
    };

    const draw = (now) => {
      start ||= now;
      const t = still ? 99 : (now - start) / 1000;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#ffffff";
      for (const [x, level, delay, phase, alpha] of dots) {
        const v = Math.min(1, Math.max(0, (t - delay) / 1.6));
        if (!v) continue;
        // up from a narrow vent, easing into place
        const rise = 1 - Math.pow(1 - v, 3); // a soft rise, no overshoot
        const spread = 1 - Math.pow(1 - v, 2);
        const px = (0.5 + (x - 0.5) * spread) * w + (still ? 0 : Math.sin(now / 1800 + phase) * 0.6);
        const py = h - level * rise * h * 0.8 + (still ? 0 : Math.sin(now / 1400 + phase * 3) * (0.5 + level));
        ctx.globalAlpha = alpha;
        ctx.fillRect(px, py, 1.5, 1.5);
      }
    };

    const loop = (now) => { draw(now); raf = requestAnimationFrame(loop); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    const resize = new ResizeObserver(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = el.clientWidth; h = el.clientHeight;
      el.width = w * dpr; el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (still) draw(0);
    });
    resize.observe(el);

    // erupts each time the footer comes into view
    const watch = new IntersectionObserver(([entry]) => {
      if (still) return;
      if (entry.intersectionRatio >= 0.3 && !raf) { start = 0; raf = requestAnimationFrame(loop); }
      if (!entry.isIntersecting) { stop(); ctx.clearRect(0, 0, w, h); }
    }, { threshold: [0, 0.3] });
    watch.observe(el);

    return () => { stop(); resize.disconnect(); watch.disconnect(); };
  }, []);

  return <canvas className="cfoot__geyser" ref={ref} aria-hidden="true" />;
}

export default function CompanyFooter() {
  return (
    <footer className="cfoot" id="contact">
      <Geyser />
      <div className="cfoot__top">
        <div className="cfoot__brand">
          <img src={LOGO} alt="Asha" />
          <p>Built for Possibility.</p>
        </div>
        <nav aria-label="Footer">
          <div>
            <h3>Models</h3>
            <a href="/idia">Asha Idia</a>
            <a href="#models">All models</a>
          </div>
          <div>
            <h3>Company</h3>
            <a href="#vision">Our vision</a>
          </div>
          <div>
            <h3>Contact</h3>
            <button type="button" onClick={contact}>Email us</button>
          </div>
        </nav>
      </div>
      <div className="cfoot__legal">
        <p>© {new Date().getFullYear()} Asha Technologies</p>
        <p className="cfoot__credits">
          3D models, converted to dots:{" "}
          <a href="https://sketchfab.com/3d-models/human-head-41319c63c3d34f7ea6b04bf2b8c092f1">Human head</a> by ADAMA,{" "}
          <a href="https://sketchfab.com/3d-models/humanoid-robot-face-1532b74a76dc43d18a4fc2c5ba1f2229">Humanoid Robot Face</a> by kito1704,{" "}
          <a href="https://sketchfab.com/3d-models/glasses-007651a9450746a5b6c5a126d484cd52">Glasses</a> by Marius.Eder,{" "}
          <a href="https://sketchfab.com/3d-models/canon-dslr-camera-9b3e8c1b918048bd9a73705a92ca8124">Canon DSLR Camera</a> by rahuldrocksiingh,{" "}
          <a href="https://sketchfab.com/3d-models/car-acccd15d4e454399a39dbe40f4f6df71">Car</a> by cuadot,{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        </p>
      </div>
    </footer>
  );
}
