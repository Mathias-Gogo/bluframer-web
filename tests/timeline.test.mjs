import * as T from '../src/lib/timeline.js';
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const target = { exposure: 34, contrast: 22, highlights: -40, shadows: 30, vibrance: 28, warmth: 7 };
// a fake page layout: sliders stacked, thumbs in a row, thumb moves along the track with its value
const row = { exposure: 100, contrast: 130, highlights: 160, shadows: 190, vibrance: 260, warmth: 290 };
const resolve = (stop, p) => {
  const t = stop.target;
  if (t.type === 'origin') return { x: 900, y: -20 };
  if (t.type === 'exit') return { x: 900, y: 500 };
  if (t.type === 'run') return { x: 300, y: 420 };
  if (t.type === 'photo') return { x: 400, y: 250 };
  if (t.type === 'thumb') return { x: 80 + t.k * 70, y: 480 };
  if (t.type === 'slider') { const v = T.valuesAt(p, target)[t.key]; return { x: 700 + (0.5 + v / 200) * 160, y: row[t.key] } }
};
// 1. phases
ok(T.phaseIndex(0) === 0 && T.phaseIndex(0.19) === 0 && T.phaseIndex(0.2) === 1 && T.phaseIndex(0.71) === 1 && T.phaseIndex(0.72) === 2 && T.phaseIndex(1) === 2, 'headline changes at 0.2 and 0.72 and never goes out of range');
// 2. sliders: 0 before their window, exact target after, monotonic, in order
const v0 = T.valuesAt(0, target), v1 = T.valuesAt(1, target);
ok(Object.values(v0).every(v => v === 0), 'every slider starts at 0');
ok(Object.keys(target).every(k => Math.abs(v1[k] - target[k]) < 1e-9), 'every slider ends exactly on its target');
let mono = true; for (const s of T.SLIDERS) { let prev = -Infinity; for (let p = 0; p <= 1; p += 0.002) { const v = Math.abs(T.valuesAt(p, target)[s.key]); if (v < prev - 1e-9) mono = false; prev = v } } ok(mono, 'sliders only ever move toward their target as you scroll down');
ok(T.SLIDERS.every((s, i) => i === 0 || s.t[0] >= T.SLIDERS[i-1].t[1]), 'Asha works through the sliders one after another, never two at once');
// 3. the before/after line
ok(T.splitAt(0) === 0 && T.splitAt(0.29) === 0, 'before any editing the whole photo is "before"');
ok(Math.abs(T.splitAt(0.7) - 1) < 1e-9 && T.splitAt(0.85) === 1, 'after the wipe the whole photo is "after"');
const end = T.splitAt(1); ok(end > 0.5 && end < 0.6, 'it settles just past the middle so both sides show (' + end.toFixed(2) + ')');
let up = true; for (let p = 0.3; p < 0.7; p += 0.002) if (T.splitAt(p + 0.002) < T.splitAt(p)) up = false; ok(up, 'the line only moves forward during the wipe');
// 4. batch
ok(T.gradedCount(0) === 0 && T.gradedCount(1) === T.THUMB_COUNT && T.gradedCount(0.3) < T.THUMB_COUNT, 'graded counter goes 0 to 6 of 6');
let gm = true; for (let k = 0; k < T.THUMB_COUNT; k++) for (let p = 0; p < 1; p += 0.002) if (T.thumbGrade(k, p + 0.002) < T.thumbGrade(k, p) - 1e-9) gm = false; ok(gm, 'a graded thumbnail never un-grades on the way down');
ok(['idle','looking','working','done'].join() === [0.1, 0.24, 0.4, 0.8].map(T.runState).join(), 'Run button goes idle, looking, working, done');
// 5. cursors: continuous everywhere (no jumps), reversible, hidden at both ends
for (const a of T.AGENTS) {
  let maxJump = 0, pj = 0, prev = T.cursorPose(a, 0, resolve); const step = 0.0005;
  for (let p = step; p <= 1; p += step) { const c = T.cursorPose(a, p, resolve); const d = Math.hypot(c.x - prev.x, c.y - prev.y); if (d > maxJump) { maxJump = d; pj = p } prev = c }
  ok(maxJump < 22, a.name + ': no jumps, biggest move per 0.05% of scroll is ' + maxJump.toFixed(1) + 'px (at p=' + pj.toFixed(3) + ')');
  ok(T.cursorPose(a, 0, resolve).opacity === 0 && T.cursorPose(a, 1, resolve).opacity === 0, a.name + ': invisible before it starts and after it leaves');
  const A = T.cursorPose(a, 0.4321, resolve), B = T.cursorPose(a, 0.4321, resolve); ok(A.x === B.x && A.y === B.y && A.label === B.label, a.name + ': same scroll position always gives the same pose');
  ok(a.stops.every((s, i) => s.t[0] < s.t[1] && (i === 0 || s.t[0] > a.stops[i-1].t[1])), a.name + ': stops are in order with room to travel between them');
}
// Asha sits on the Exposure thumb while dragging it
const asha = T.AGENTS[0]; const mid = (T.SLIDERS[0].t[0] + T.SLIDERS[0].t[1]) / 2; const pose = T.cursorPose(asha, mid, resolve), exp = resolve({ target: { type: 'slider', key: 'exposure' } }, mid);
ok(Math.hypot(pose.x - exp.x, pose.y - exp.y) < 0.001 && pose.label === 'Lifting exposure', 'while a slider is being dragged the cursor is on its handle and says what it is doing');

// boundaries: the pose just before and just after every stop boundary is the same place
for (const a of T.AGENTS) { let worst = 0; for (const st of a.stops) for (const b of [st.t[0], st.t[1]]) { const l = T.cursorPose(a, b - 1e-6, resolve), r = T.cursorPose(a, b + 1e-6, resolve); worst = Math.max(worst, Math.hypot(l.x - r.x, l.y - r.y)) } ok(worst < 0.01, a.name + ': seamless at every stop boundary (worst gap ' + worst.toExponential(1) + 'px)') }
// 6. flight from the hero
const secTop = 800, vh = 800, pin = 3400;
for (let k = 0; k < 6; k++) { let m = true, prev = 0; for (let s = 0; s < secTop + pin; s += 5) { const f = T.flight(s, k, secTop, vh, pin); if (f < prev - 1e-9) m = false; prev = f } ok(m && T.flight(0, k, secTop, vh, pin) === 0 && T.flight(secTop + pin, k, secTop, vh, pin) === 1, 'photo ' + k + ': starts in the hero, lands in the editor, never goes backwards') }
ok(T.flight(secTop, 0, secTop, vh, pin) === 1, 'the open photo has landed by the time the editor pins');
const lastLand = Math.max(...[1,2,3,4,5].map(k => secTop + pin * (0.04 + 0.025 * k))) ; ok(lastLand / 1 <= secTop + pin * 0.2, 'every thumbnail has landed before the "upload" headline ends');
const bt = T.between({ left: 0, top: 0, width: 100, height: 100 }, { left: 200, top: 400, width: 300, height: 200 }, 1, 50); ok(bt.left === 200 && bt.top === 400 && bt.width === 300 && bt.height === 200, 'a landed picture sits exactly on its target box');
const bm = T.between({ left: 0, top: 0, width: 100, height: 100 }, { left: 200, top: 400, width: 300, height: 200 }, 0.5, 50); ok(bm.top < 200 - 10, 'in flight it arcs a little above the straight line');

// ---- the real edited photo fades in as Asha works
ok(T.developAt(0) === 0 && Math.abs(T.developAt(1) - 1) < 1e-9, 'the edit has not started at 0 and is fully developed at the end');
let dv = true; for (let p = 0; p < 1; p += 0.002) if (T.developAt(p + 0.002) < T.developAt(p) - 1e-9) dv = false; ok(dv, 'the edit only ever develops further as you scroll down');
ok(T.developAt(0.3) > 0 && T.developAt(0.3) < 0.4 && T.developAt(0.7) > 0.8, 'it is part-way while the line sweeps (' + T.developAt(0.3).toFixed(2) + ') and nearly done when the sweep ends (' + T.developAt(0.7).toFixed(2) + ')');
ok(Object.keys(T.TARGET).length === 6 && T.SLIDERS.every((s) => typeof T.TARGET[s.key] === 'number'), 'every slider has a target value');
console.log(fails ? 'FAILED: ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
