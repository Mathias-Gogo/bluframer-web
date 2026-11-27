import { stepSpring, makeAgent, tick, TASKS } from '../src/lib/agents.js';
import { createLoop } from '../src/lib/loop.js';
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
// seeded random so the run is repeatable
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---- spring
const a = { x: 0, y: 0, vx: 0, vy: 0 }; let maxX = 0; for (let i = 0; i < 240; i++) { stepSpring(a, 500, 300, 1 / 60); maxX = Math.max(maxX, a.x) }
ok(Math.abs(a.x - 500) < 2 && Math.abs(a.y - 300) < 2, 'spring settles on the target after 4s (' + a.x.toFixed(1) + ',' + a.y.toFixed(1) + ')');
ok(maxX <= 500.5, 'spring never overshoots (max x ' + maxX.toFixed(2) + ')');
const f60 = { x: 0, y: 0, vx: 0, vy: 0 }, f20 = { x: 0, y: 0, vx: 0, vy: 0 }; for (let i = 0; i < 60; i++) stepSpring(f60, 500, 0, 1 / 60); for (let i = 0; i < 20; i++) stepSpring(f20, 500, 0, 1 / 20);
ok(Math.abs(f60.x - f20.x) < 6, 'same motion at 60fps and 20fps after 1s (' + f60.x.toFixed(1) + ' vs ' + f20.x.toFixed(1) + ')');
const big = { x: 0, y: 0, vx: 0, vy: 0 }; stepSpring(big, 500, 500, 1.5); ok(Number.isFinite(big.x) && big.x <= 501, 'a long frame (tab was in the background) does not blow up');

// ---- wandering
const rects = [{ x: 40, y: 80, w: 150, h: 190 }, { x: 260, y: 40, w: 120, h: 120 }, { x: 980, y: 60, w: 140, h: 170 }, { x: 40, y: 420, w: 140, h: 140 }, { x: 1000, y: 400, w: 150, h: 180 }, { x: 600, y: 0, w: 0, h: 0 }];
const agents = [makeAgent(0, 'Asha', 'violet', 700, 300), makeAgent(1, 'Agent 2', 'blue', 100, 100), makeAgent(2, 'Agent 3', 'orange', 1000, 500)];
let t = 0, clash = 0, outside = 0, restsOn = new Set(), trips = 0, hiddenPick = 0; const dt = 1 / 60, tasks = new Set();
for (let f = 0; f < 60 * 120; f++) {
  t += dt;
  for (const ag of agents) {
    const taken = new Set(agents.filter(o => o !== ag && o.photo >= 0).map(o => o.photo));
    if (tick(ag, dt, t, rects, taken, rnd)) { trips++; if (rects[ag.photo].w === 0) hiddenPick++ }
    if (ag.x < -50 || ag.x > 1250 || ag.y < -50 || ag.y > 700) outside++;
    if (ag.mode === 'rest') { restsOn.add(ag.photo); tasks.add(ag.task); const r = rects[ag.photo]; if (ag.x < r.x - 1 || ag.x > r.x + r.w + 1 || ag.y < r.y - 1 || ag.y > r.y + r.h + 1) outside++ }
  }
  const resting = agents.filter(o => o.mode === 'rest' && o.photo >= 0).map(o => o.photo); if (new Set(resting).size !== resting.length) clash++;
}
ok(trips > 40, 'in 2 minutes the three agents made ' + trips + ' trips between photos');
ok(outside === 0, 'agents never leave the screen, and rest inside the photo they chose');
ok(clash === 0, 'two agents never rest on the same photo');
ok(hiddenPick === 0, 'photos that are hidden (zero size, e.g. on a phone) are never chosen');
ok([0,1,2,3,4].every(i => restsOn.has(i)), 'every visible photo gets visited');
ok(tasks.size >= 6 && [...tasks].every(x => TASKS.includes(x)), 'the label changes between ' + tasks.size + ' different tasks');
const only = [{ x: 10, y: 10, w: 100, h: 100 }]; const solo = makeAgent(0, 'x', 'violet'); let ts = 0, moved = false; for (let f = 0; f < 600; f++) { ts += dt; moved = tick(solo, dt, ts, only, new Set(), rnd) || moved } ok(moved && Number.isFinite(solo.x), 'a single photo is fine: the agent goes there and stays');
const none = makeAgent(0, 'x', 'violet'); let tn = 0; for (let f = 0; f < 600; f++) { tn += dt; tick(none, dt, tn, [{ x: 0, y: 0, w: 0, h: 0 }], new Set(), rnd) } ok(Number.isFinite(none.x), 'no visible photos at all: nothing breaks');

// ---- loop
let now = 0, timers = []; const setT = (fn, ms) => { const id = timers.length + 1; timers.push({ id, at: now + ms, fn, live: true }); return id }; const clearT = (id) => { const t = timers.find(x => x.id === id); if (t) t.live = false };
const advance = (ms) => { const end = now + ms; for (;;) { const nx = timers.filter(x => x.live && x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!nx) break; now = nx.at; nx.live = false; nx.fn() } now = end };
const seen = []; const loop = createLoop([100, 200, 300], (i) => seen.push(i), { setT, clearT });
loop.start(); loop.start(); ok(seen.join() === '0', 'start shows scene 0 straight away, and starting twice does not double up');
advance(100); advance(200); advance(300); ok(seen.join() === '0,1,2,0', 'it walks 0, 1, 2 and wraps back to 0 on time');
loop.stop(); advance(5000); ok(seen.join() === '0,1,2,0', 'stop really stops it');
loop.reset(); ok(seen[seen.length - 1] === 0 && loop.step === 0, 'reset goes back to scene 0');
loop.start(); advance(100); ok(seen[seen.length - 1] === 1, 'start after reset begins again from the start');
console.log(fails ? 'FAILED: ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
