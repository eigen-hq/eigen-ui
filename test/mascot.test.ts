// The mascot's loop without a browser: how often it draws, and what it writes.
import { test } from "node:test";
import assert from "node:assert/strict";

let now = 1000, frames: ((t: number) => void)[] = [], timers: { at: number; run: () => void }[] = [];
const g = globalThis as Record<string, unknown>;
g.matchMedia = () => ({ matches: false });
g.addEventListener = () => {};
g.requestAnimationFrame = (f: (t: number) => void) => frames.push(f);
g.performance = { now: () => now };
g.setTimeout = (run: () => void, ms: number) => {
  const t = { at: now + ms, run };
  timers.push(t);
  return t;
};
g.clearTimeout = (t: { at: number; run: () => void }) => (timers = timers.filter((x) => x !== t));
const { animate, hop } = await import("../dist/src/mascot/mascot.js");

// Sixty frames a second: how many of them drew, over so many seconds.
let writes = 0;
function run(seconds: number) {
  let drew = 0;
  for (let i = 0; i < seconds * 60; i++) {
    now += 1000 / 60;
    for (const t of timers.filter((x) => x.at <= now)) {
      timers = timers.filter((x) => x !== t);
      t.run();
    }
    const due = frames;
    frames = [];
    for (const f of due) f(now);
    if (due.length) drew++;
  }
  return drew;
}
const face = () => {
  const parts = ["b", "el", "er", "al", "sl", "ar", "sr"].map((name) => ({ getAttribute: () => name, setAttribute: () => void writes++ }));
  return { querySelectorAll: () => parts, getBoundingClientRect: () => ({ left: 0, top: 0, width: 24, height: 24 }) } as unknown as SVGSVGElement;
};

test("a face at rest draws a few times a second, and every frame while it moves", () => {
  const el = face(), a = animate(el, () => "neutral");
  run(1);
  writes = 0;
  const atRest = run(20) / 20;
  assert.ok(atRest > 5 && atRest < 14, `${atRest} a second at rest`);
  assert.ok(writes / 20 < 200, `${writes / 20} attributes a second at rest`);
  hop(el);
  assert.equal(run(0.4), 24, "a hop is drawn in every frame");
  run(2);
  a.update(() => "think");
  assert.equal(run(1), 60, "one that thinks is drawn in every frame");
  a.update(() => "hello");
  assert.equal(run(2), 120, "a greeting waves");
  run(3);
  const greeted = run(20) / 20;
  assert.ok(greeted > 5 && greeted < 14, `${greeted} a second once it has greeted`);
  a.destroy();
  run(1);
  assert.equal(run(1), 0, "nothing runs without a face");
});
