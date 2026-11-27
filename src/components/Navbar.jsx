import { useEffect, useState } from "react";
import { logoOnLight, logoOnDark, menuLinks, toHome } from "../images";
import { APP_URL } from "../content";
import "./Navbar.css";

// the pill shows the first four; the footer lists them all
const LINKS = menuLinks.slice(0, 4);

/* One dark pill: logo, links, and the call to action. On a phone the links tuck into a sheet under the pill. */
export default function Navbar() {
  const [open, setOpen] = useState(false);

  // Esc and a tap anywhere else close the sheet
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    const onDown = (e) => { if (!e.target.closest(".nav")) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, [open]);

  return (
    <header className="nav" data-open={open}>
      <nav className="nav__pill" aria-label="Main">
        <a className="nav__badge" href={toHome("#top")} aria-label="Asha home">
          <img className="nav__logo nav__logo--light" src={logoOnLight} alt="" />
          <img className="nav__logo nav__logo--dark" src={logoOnDark} alt="" />
        </a>

        <ul className="nav__links">
          {LINKS.map((l) => <li key={l.label}><a href={toHome(l.href)}>{l.label}</a></li>)}
        </ul>

        <a className="nav__cta" href={APP_URL}>Try out Asha</a>

        <button type="button" className="nav__burger" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="nav-sheet" onClick={() => setOpen((o) => !o)}>
          <i /><i />
        </button>
      </nav>

      <div className="nav__sheet" id="nav-sheet">
        {menuLinks.map((l) => <a key={l.label} href={toHome(l.href)} onClick={() => setOpen(false)}>{l.label}</a>)}
      </div>
    </header>
  );
}
