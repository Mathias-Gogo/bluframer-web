import { useEffect, useState } from "react";
import { logoOnDark, logoOnLight, menuLinks, toHome } from "../images";
import { APP_URL } from "../content";
import "./IdiaNav.css";

// Logo on the left, links in the middle, button on the right. On phones the links open from a menu.
export default function IdiaNav() {
    const [open, setOpen] = useState(false);
    const [dark, setDark] = useState(false); // true once the page is past the light hero

    useEffect(() => {
        const onScroll = () => setDark(window.scrollY > (document.querySelector(".hero")?.offsetHeight ?? 600) - 72);
        const onKey = (e) => e.key === "Escape" && setOpen(false);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        document.addEventListener("keydown", onKey);
        return () => { window.removeEventListener("scroll", onScroll); document.removeEventListener("keydown", onKey); };
    }, []);

    return (
        <header className="inav" data-dark={dark} data-open={open}>
            <nav className="inav__bar" aria-label="Main">
                <a className="inav__logo" href="/" aria-label="Asha home"><img src={dark ? logoOnDark : logoOnLight} alt="" /></a>
                <ul>
                    {menuLinks.map((l) => <li key={l.label}><a href={toHome(l.href)}>{l.label}</a></li>)}
                </ul>
                <a className="inav__cta" href={APP_URL}>Try out Asha</a>
                <button type="button" className="inav__burger" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((o) => !o)}><i /><i /></button>
            </nav>
            {open && (
                <div className="inav__sheet">
                    {menuLinks.map((l) => <a key={l.label} href={toHome(l.href)} onClick={() => setOpen(false)}>{l.label}</a>)}
                </div>
            )}
        </header>
    );
}