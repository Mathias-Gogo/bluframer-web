import { useEffect, useState } from "react";
import IdiaNav from "./components/IdiaNav";
import Hero from "./components/Hero";
import EditorDemo from "./components/EditorDemo";
import Features from "./components/Features";
import Pricing from "./components/Pricing";
import Closer from "./components/Closer";
import Footer from "./components/Footer";
import { demoUrl, afterUrl, DEMO_FALLBACK, FLAT_FX, EDIT_FX } from "./content";

const load = (url) =>
  new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });

/* The two pictures in the editor demo: the RAW ("before") and the real export from the app ("after").
   If one fails to load, the other stands in for both and CSS filters tell them apart, so the demo never shows a broken image. */
function useDemo() {
  const [demo, setDemo] = useState({ hero: demoUrl(900), before: demoUrl(1300), after: afterUrl(), ar: 0, beforeFx: "", afterFx: "" });
  useEffect(() => {
    let live = true;
    (async () => {
      const [b, a] = await Promise.all([load(demoUrl(1300)), load(afterUrl())]);
      let before = b ? demoUrl(1300) : null, after = a ? afterUrl() : null, shape = a || b, beforeFx = "", afterFx = "";
      if (!before && !after) { shape = await load(DEMO_FALLBACK); before = after = DEMO_FALLBACK; }
      if (!before) { before = after; beforeFx = FLAT_FX; }
      if (!after) { after = before; afterFx = EDIT_FX; }
      if (before === after && !beforeFx) { beforeFx = FLAT_FX; afterFx = EDIT_FX; }
      if (!live) return;
      const ar = shape ? Math.min(1.9, Math.max(0.6, shape.naturalWidth / shape.naturalHeight)) : 1.5;
      setDemo({ hero: before === demoUrl(1300) ? demoUrl(900) : before, before, after, ar, beforeFx, afterFx });
    })();
    return () => { live = false; };
  }, []);
  return demo;
}

export default function App() {
  const demo = useDemo();

  // switches on the home page's own colours (see styles/tokens.css)
  useEffect(() => {
    document.documentElement.dataset.page = "home";
    return () => { delete document.documentElement.dataset.page; };
  }, []);

  const leadRatio = demo.ar ? Math.min(1.5, Math.max(0.75, 1 / demo.ar)) : 1.2;
  return (
    <>
      <IdiaNav />
      <main>
        <Hero demoSrc={demo.hero} demoFx={demo.beforeFx} leadRatio={leadRatio} />
        <EditorDemo demo={demo} />
        <Features />
        <Pricing />
        <Closer />
      </main>
      <Footer />
    </>
  );
}