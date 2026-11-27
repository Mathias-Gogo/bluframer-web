# How the home page works

One story: **agents edit your pictures, then you deliver them safely.**
Hero, a pinned editor you scroll through, four feature cards, pricing, a closing call to action, footer.

## Look and feel

The home page uses the app's palette and Manrope, and follows the system's light or dark setting. The palette lives in
`src/styles/tokens.css` under `:root[data-page="home"]` (same variable names as the app: `--ink`, `--paper`, `--panel`,
`--muted`, `--accent`, `--ai`...). The page switches itself on by setting `data-page="home"` on `<html>`.

- **To change the font** for the home page, navbar and footer: change `--font-sans` in that block (and the Manrope link in `index.html`).
- The Wall pages keep their own hand-drawn look. To give them Manrope too, set `--font-display` and `--font-body` to
  `var(--font-sans)` in the main `:root` block at the top of `tokens.css`.

## The editor: scroll position is the only input

The editor section is tall (520vh) and its stage is `position: sticky`, so it stays on screen while you scroll through it.
Everything inside it (the headline, each cursor, each slider, the before/after line, the thumbnails ticking) is worked out
from **one number**, `p`, from 0 to 1, in `src/lib/timeline.js`. Nothing is "played", so scrolling back replays it exactly in reverse.

| File | What it does | Has DOM? |
| --- | --- | --- |
| `lib/timeline.js` | Headlines, slider windows, cursor stops, before/after line, how far the edit has developed, flight of pictures from the hero | no |
| `lib/agents.js` | The wandering hero cursors (spring physics, which photo to visit) | no |
| `lib/loop.js` | Steps the four feature animations through their scenes | no |
| `components/EditorDemo.jsx` | Measures the page and draws `p` | yes |

`npm test` checks the three logic files without a browser.

## The two editor pictures

`before` is a RAW (.dng) on Cloudinary, asked for as a `.jpg`. `after` is the real 1080p export of the same photo from the app.
Both URLs are in `src/content.js`. The "after" picture is laid over the "before" and faded in as the sliders move, while the
before/after line sweeps across. The slider numbers (`TARGET` in `timeline.js`) are for show.
If either picture fails to load, the other stands in for both and CSS filters tell them apart (see `useDemo` in `App.jsx`).

## Things you will want to change

- **Words, photos, plans:** `src/content.js`. The pricing table is a copy of the app's plans (the app's catalogue needs a login), so change a price there when it changes in the app.
- **The four feature cards:** `components/Features.jsx`. Each card is a small scene (`BatchScene`, `DeskScene`, `ClientScene`, `InboxScene`) that loops while it is on screen. The wording on the screens is the app's own wording.
- **When each slider moves and each cursor arrives:** `SLIDERS` and `AGENTS` in `lib/timeline.js` (times are fractions of the scroll, 0 to 1).
- **How long the pinned section is:** `.ed { height: 520svh }` in `EditorDemo.css`.
- **Navbar links:** `menuLinks` in `src/images.js` (the pill shows the first four, the footer and phone menu show all five).

## Notes

- The pictures that come down from the hero are fixed-position copies (`.fly`), moved each frame between the hero card and their place in the editor.
- With "reduce motion" on, nothing pins or moves: the editor shows one finished frame and the cursors stay still.
- `main { overflow-x: clip }` stops anything poking out sideways. (`clip`, unlike `hidden`, keeps `position: sticky` working.)
