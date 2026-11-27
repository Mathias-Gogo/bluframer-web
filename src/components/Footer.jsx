import { useEffect, useRef } from "react";
import Logo from "./Logo";
import { menuLinks, toHome } from "../images";
import { APP_URL } from "../content";
import "./Footer.css";

// Both inboxes, stored encoded and only joined when someone taps Contact,
// so the addresses never appear in the page's HTML for scrapers to collect.
const INBOXES = ["ZW5laWthcmVhd2FqaW1hdGhpYXNAZ21haWwuY29t", "ZmluaWFrZW5lQGdtYWlsLmNvbQ=="];

function openMail() {
    const to = INBOXES.map((x) => atob(x)).join(",");
    window.location.href = `mailto:${to}?subject=${encodeURIComponent("Hello Asha")}`;
}

const SWEEP = 2800; // ms for the line to go from one side to the other

/* The big faint wordmark is a before/after slider, like the one in the editor. Left of the line the letters are a shade
   darker (edited), right of it they are the raw file. It follows your pointer, and sweeps by itself when nobody is touching it. */
export default function Footer() {
    const word = useRef(null);

    useEffect(() => {
        const el = word.current;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let x = 0.5, target = 0.5, raf = 0, on = false, held = false, t0 = performance.now();
        const set = (v) => el.style.setProperty("--x", `${(v * 100).toFixed(2)}%`);
        const frame = (now) => {
            raf = 0;
            if (!on) return;
            if (!held) target = 0.5 + 0.46 * Math.sin((now - t0) / (SWEEP / Math.PI));
            x += (target - x) * 0.1;
            set(x);
            raf = requestAnimationFrame(frame);
        };
        const move = (e) => {
            const r = el.getBoundingClientRect();
            target = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
            held = true;
        };
        const leave = () => {
            // carry on sweeping from wherever the line is now, so it does not jump
            const s = Math.max(-1, Math.min(1, (x - 0.5) / 0.46));
            t0 = performance.now() - Math.asin(s) * (SWEEP / Math.PI);
            held = false;
        };
        set(0.5);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        const io = new IntersectionObserver(([e]) => {
            on = e.isIntersecting && !reduce;
            if (on && !raf) raf = requestAnimationFrame(frame);
        }, { threshold: 0.1 });
        io.observe(el);
        return () => {
            on = false; cancelAnimationFrame(raf); io.disconnect();
            el.removeEventListener("pointermove", move);
            el.removeEventListener("pointerleave", leave);
        };
    }, []);

    return (
        <footer id="contact" className="ft">
            <div className="ft__panel">
                <div className="ft__card">
                    <div className="ft__top">
                        <div className="ft__brand">
                            <Logo />
                            <p>Asha helps photographers edit faster with AI agents, then deliver their pictures in a protected gallery.</p>
                            <button type="button" className="ft__contact" onClick={openMail}>Contact the team</button>
                        </div>

                        <nav className="ft__cols" aria-label="Explore">
                            <div>
                                <h3>Product</h3>
                                {menuLinks.slice(0, 3).map((l) => <a key={l.label} href={toHome(l.href)}>{l.label}</a>)}
                            </div>
                            <div>
                                <h3>Community</h3>
                                {menuLinks.slice(3).map((l) => <a key={l.label} href={toHome(l.href)}>{l.label}</a>)}
                            </div>
                            <div>
                                <h3>Start</h3>
                                <a href={APP_URL}>Try out Asha</a>
                                <button type="button" onClick={openMail}>Contact</button>
                            </div>
                        </nav>
                    </div>

                    <div className="ft__base">
                        <p>&copy; {new Date().getFullYear()} Asha Creative Technologies. All rights reserved.</p>
                        <p>asha.com.ng</p>
                    </div>
                </div>

                <div className="ft__word" ref={word} aria-hidden="true">
                    <span className="ft__w ft__w--raw">asha</span>
                    <span className="ft__w ft__w--edit">asha</span>
                    <i className="ft__line"><b /></i>
                </div>
            </div>
        </footer>
    );
}
