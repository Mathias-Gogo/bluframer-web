/* The editor demo as a function of scroll.
 *
 * Everything the page shows in the editor section (which headline, where each cursor is, how far each
 * slider has moved, where the before/after line sits) is worked out from ONE number: p, how far through
 * the pinned section you have scrolled, from 0 to 1. Because nothing is "played", scrolling back
 * replays it exactly in reverse.
 *
 * No DOM in here, so it can be tested on its own. The page supplies `resolve(stop, p)`, which turns a
 * target ("the Exposure slider", "thumbnail 3") into a pixel position.
 */

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // easeInOutCubic
export const win = (p, a, b) => clamp01((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- the three headlines ---------- */
export const PHASES = [
  { id: "upload", from: 0, to: 0.2, title: "Upload your RAW images", note: "Drop in a whole shoot. There is nothing to set up first." },
  { id: "edit", from: 0.2, to: 0.72, title: "Edit them in seconds", note: "Asha and her agents grade every photo at the same time." },
  { id: "tune", from: 0.72, to: 1.01, title: "Fine-tune to your taste", note: "Every slider is still yours. Change anything you like." },
];
export const phaseIndex = (p) => Math.max(0, PHASES.findIndex((ph) => p >= ph.from && p < ph.to));

/* ---------- sliders ----------
   t = when Asha is on this slider (she drags it from 0 to its value in that time) */
export const SLIDERS = [
  { key: "exposure", section: "Light", label: "Exposure", t: [0.27, 0.34], act: "Lifting exposure" },
  { key: "contrast", section: "Light", label: "Contrast", t: [0.36, 0.43], act: "Adding contrast" },
  { key: "highlights", section: "Light", label: "Highlights", t: [0.45, 0.52], act: "Recovering highlights" },
  { key: "shadows", section: "Light", label: "Shadows", t: [0.54, 0.61], act: "Opening shadows" },
  { key: "vibrance", section: "Color", label: "Vibrance", t: [0.76, 0.83], act: "Boosting vibrance" },
  { key: "warmth", section: "Color", label: "Warmth", t: [0.85, 0.92], act: "Warming the tones" },
];

/** Where each slider ends up. They are for show: the "after" picture is the real export from the app, not computed from these. */
export const TARGET = { exposure: 12, contrast: 14, highlights: -28, shadows: 26, vibrance: 9, warmth: 4 };

// how much each slider matters to the look, so the picture "develops" as Asha works through them (adds up to 1)
const WEIGHT = { exposure: 0.28, contrast: 0.2, highlights: 0.16, shadows: 0.2, vibrance: 0.09, warmth: 0.07 };

/** How far the edit has developed, 0 to 1. The "after" picture is faded in by this, so it builds up as the sliders move. */
export function developAt(p) {
  let d = 0;
  for (const s of SLIDERS) d += WEIGHT[s.key] * ease(win(p, s.t[0], s.t[1]));
  return d;
}

/** Every slider's value at p, given where each one ends up (a float, so the picture changes smoothly). */
export function valuesAt(p, target) {
  const out = {};
  for (const s of SLIDERS) out[s.key] = target[s.key] * ease(win(p, s.t[0], s.t[1]));
  return out;
}

/** How much of the photo, from the left, shows the edited version (0 to 1). The before/after line sits here. */
export function splitAt(p) {
  const wipe = ease(win(p, 0.3, 0.7));
  const settle = ease(win(p, 0.93, 1));
  return wipe * (1 - 0.45 * settle); // ends a little past the middle, so you see both
}

/* ---------- the batch ---------- */
export const THUMB_COUNT = 6; // thumbnail 0 is the open photo, 1 to 5 are the rest of the batch
const THUMB_T = { 1: [0.31, 0.35], 2: [0.37, 0.41], 3: [0.43, 0.47], 4: [0.33, 0.37], 5: [0.39, 0.43] };
export const thumbGrade = (k, p) => (k === 0 ? ease(win(p, 0.27, 0.61)) : ease(win(p, THUMB_T[k][0], THUMB_T[k][1])));
export const gradedCount = (p) => { let n = 0; for (let k = 0; k < THUMB_COUNT; k++) if (thumbGrade(k, p) >= 0.999) n++; return n; };

/** What the Run button and the "Asha is looking" pill show. */
export function runState(p) {
  if (p < 0.21) return "idle";
  if (p < 0.27) return "looking"; // the pill is up, the cursors have not started yet (same as the app)
  if (p < 0.64) return "working";
  return "done";
}

/* ---------- the cursors ----------
   Each agent visits targets in order. t = [arrive, leave]; between two stops it travels. */
export const AGENTS = [
  {
    id: "asha", name: "Asha", color: "violet",
    stops: [
      { target: { type: "run" }, t: [0.15, 0.21], act: "Run Asha" },
      ...SLIDERS.slice(0, 4).map((s) => ({ target: { type: "slider", key: s.key }, t: s.t, act: s.act })),
      { target: { type: "photo" }, t: [0.64, 0.72], act: "Checking the result" },
      ...SLIDERS.slice(4).map((s) => ({ target: { type: "slider", key: s.key }, t: s.t, act: s.act })),
    ],
  },
  {
    id: "a2", name: "Agent 2", color: "blue",
    stops: [
      { target: { type: "thumb", k: 1 }, t: THUMB_T[1], act: "Grading photo 2" },
      { target: { type: "thumb", k: 2 }, t: THUMB_T[2], act: "Grading photo 3" },
      { target: { type: "thumb", k: 3 }, t: THUMB_T[3], act: "Grading photo 4" },
    ],
  },
  {
    id: "a3", name: "Agent 3", color: "orange",
    stops: [
      { target: { type: "thumb", k: 4 }, t: THUMB_T[4], act: "Grading photo 5" },
      { target: { type: "thumb", k: 5 }, t: THUMB_T[5], act: "Grading photo 6" },
      { target: { type: "photo" }, t: [0.5, 0.56], act: "Matching the batch" },
    ],
  },
];

const LEAD = 0.08; // how early before its first stop a cursor starts to appear and travel
const TAIL = 0.07; // how long it takes to leave after its last stop

/**
 * Where an agent is at p. Returns { x, y, opacity, label }.
 * resolve(stop, p) gives the target's position at p; resolve({ target: { type: "origin" } }) and "exit" are the
 * places cursors come from and go to.
 */
export function cursorPose(agent, p, resolve) {
  const { stops } = agent, first = stops[0], last = stops[stops.length - 1];
  const origin = resolve({ target: { type: "origin" } }, p), exit = resolve({ target: { type: "exit" } }, p);
  if (p < first.t[0]) {
    const t = ease(win(p, first.t[0] - LEAD, first.t[0])), to = resolve(first, first.t[0]);
    return { x: lerp(origin.x, to.x, t), y: lerp(origin.y, to.y, t), opacity: win(p, first.t[0] - LEAD, first.t[0] - LEAD + 0.02), label: first.act };
  }
  if (p > last.t[1]) {
    const t = ease(win(p, last.t[1], last.t[1] + TAIL)), from = resolve(last, last.t[1]);
    return { x: lerp(from.x, exit.x, t), y: lerp(from.y, exit.y, t), opacity: 1 - win(p, last.t[1] + TAIL * 0.4, last.t[1] + TAIL), label: last.act };
  }
  for (let k = 0; k < stops.length; k++) {
    const s = stops[k];
    if (p >= s.t[0] && p <= s.t[1]) { const at = resolve(s, p); return { x: at.x, y: at.y, opacity: 1, label: s.act }; }
    const n = stops[k + 1];
    if (n && p > s.t[1] && p < n.t[0]) {
      const t = ease(win(p, s.t[1], n.t[0])), a = resolve(s, s.t[1]), b = resolve(n, n.t[0]);
      return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), opacity: 1, label: t > 0.5 ? n.act : s.act };
    }
  }
  return { x: origin.x, y: origin.y, opacity: 0, label: first.act };
}

/* ---------- the pictures coming down from the hero ----------
   s = how far the page has scrolled (px). k = 0 is the open photo, 1 to 5 the thumbnails.
   Returns 0 (still in the hero) to 1 (landed in the editor). The open photo lands exactly as the editor pins. */
export function flight(s, k, secTop, vh, pinLen) {
  const start = vh * (0.03 + 0.025 * k);
  const end = secTop + (k === 0 ? 0 : pinLen * (0.04 + 0.025 * k));
  return clamp01((s - start) / Math.max(1, end - start));
}

/** Rectangle between two boxes, `t` of the way, with a small arc so a picture feels thrown rather than slid. */
export function between(a, b, t, arcPx = 0) {
  const e = ease(t);
  return { left: lerp(a.left, b.left, e), top: lerp(a.top, b.top, e) - Math.sin(Math.PI * e) * arcPx, width: lerp(a.width, b.width, e), height: lerp(a.height, b.height, e) };
}
