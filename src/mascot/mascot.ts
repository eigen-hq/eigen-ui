// The agent is the product's mark with a face (as on the website): the two
// top blocks become eyes, the two angles a mouth. It rests as the mark and
// gets a face when it works, asks or listens. One animation loop drives
// every mascot on the page; each eases toward its mood, and once it is there
// the loop slows down: a face at rest only breathes, by a fraction of a pixel.

export const MOODS = {
  logo: { face: 0 },
  neutral: {},
  // No model answers here: it is there, with its eyes closed.
  sleep: { eyeH: 0.1, eyeW: 1.1, eyeY: 6, smile: 14, mouth: -8 },
  hello: { smile: 36, mouth: 6, tilt: 10, wobble: 1 },
  listen: { eyeH: 1.15, ly: -0.3, smile: 22, listen: 1 },
  think: { lx: 0.9, ly: -0.9, smile: 4, mouth: -10, eyeH: 0.9, writing: 1 },
  ask: { tilt: 12, eyeL: 0.85, eyeR: 1.2, lx: 0.3, ly: -0.4, smile: 14 },
  happy: { eyeH: 0.38, eyeW: 1.15, eyeY: -4, smile: 38, mouth: 8 },
  worry: { smile: -12, tilt: -8, eyeH: 0.9, eyeY: 2 },
  urgent: { eyeH: 1.25, eyeW: 1.05, smile: 0, shake: 0.5 },
  wink: { eyeL: 0.12, smile: 34, tilt: 6 },
  wow: { eyeH: 1.4, eyeW: 1.05, smile: 50, mouth: -16 },
  // Owns a mistake of its own (E-552, the soul): eyes down, a small sorry mouth.
  sorry: { smile: -8, tilt: -9, eyeH: 0.78, eyeY: 4, lx: -0.25, ly: 0.8 },
} as const;
export type Mood = keyof typeof MOODS;

const KEYS = ["face", "eyeW", "eyeH", "eyeY", "eyeL", "eyeR", "lx", "ly", "smile", "mouth", "tilt", "shake", "writing", "listen", "wobble"] as const;
type Pose = Record<(typeof KEYS)[number], number>;
type State = Pose & { seed: number; blinkAt: number; /** Seconds a greeting still waves. */ waves: number; hop: number; hopT: number; last: number };

function target(m: Mood): Pose {
  const o = MOODS[m] as Partial<Pose>;
  return {
    face: o.face ?? 1, eyeW: o.eyeW ?? 1, eyeH: o.eyeH ?? 1, eyeY: o.eyeY ?? 0, eyeL: o.eyeL ?? 1, eyeR: o.eyeR ?? 1, lx: o.lx ?? 0, ly: o.ly ?? 0,
    smile: o.smile ?? 30, mouth: o.mouth ?? 0, tilt: o.tilt ?? 0, shake: o.shake ?? 0, writing: o.writing ?? 0, listen: o.listen ?? 0, wobble: o.wobble ?? 0,
  };
}

const still = matchMedia("(prefers-reduced-motion: reduce)");
type Face = { s: State; mood: () => Mood; look: boolean; seen: boolean; /** Writes to one part what changed since the last time. */ set: (part: string, name: string, value: string) => void };
const live = new Map<SVGSVGElement, Face>();

// Where the pointer was last, for the faces whose eyes follow it.
const pointer = { x: 0, y: 0, at: -1e9 };
addEventListener("pointermove", (e) => {
  Object.assign(pointer, { x: e.clientX, y: e.clientY, at: performance.now() });
  for (const f of live.values()) if (f.look) return wake();
}, { passive: true });
/** Turns the eyes toward the pointer while it moves. */
function follow(el: SVGSVGElement, tg: Pose, now: number) {
  if (still.matches || now - pointer.at > 4000) return;
  const r = el.getBoundingClientRect(), dx = pointer.x - r.left - r.width / 2, dy = pointer.y - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160);
  tg.lx += (dx / d) * k * 1.5;
  tg.ly += (dy / d) * k * 1.6;
}

const W = (a: number, b: number, k: number) => a + (b - a) * k;
function rect(set: Face["set"], r: string, w: number, h: number, x: number | null, y: number | null, rr: number) {
  set(r, "x", (x ?? -w / 2).toFixed(2));
  set(r, "y", (y ?? -h / 2).toFixed(2));
  set(r, "width", Math.max(0, w).toFixed(2));
  set(r, "height", Math.max(0, h).toFixed(2));
  set(r, "rx", Math.max(0, Math.min(rr, w / 2, h / 2)).toFixed(2));
}
function parts(el: SVGSVGElement): Face["set"] {
  const found = new Map<string, Element>(), was = new Map<string, string>();
  for (const p of el.querySelectorAll("[data-p]")) found.set(p.getAttribute("data-p")!, p);
  return (part, name, value) => {
    const key = part + name;
    if (was.get(key) === value) return;
    was.set(key, value);
    found.get(part)!.setAttribute(name, value);
  };
}

// A greeting waves this long once it is in sight, then the head stays tilted: a page stays open all day.
const BLINK = 0.14, HOP = 0.45, WAVES = 3;
function draw(set: Face["set"], s: State, t: number) {
  const red = still.matches, L = s.face;
  const blink = red || t < s.blinkAt ? 1 : Math.min(1, Math.abs(t - s.blinkAt - 0.07) / 0.07);
  if (t > s.blinkAt + BLINK) s.blinkAt = t + 2.5 + Math.random() * 3;
  const idleX = red ? 0 : Math.sin(t * 0.7 + s.seed) * 0.25, idleY = red ? 0 : Math.cos(t * 0.5 + s.seed) * 0.15;
  const level = s.listen ? 0.35 + 0.35 * Math.sin(t * 9) + 0.2 * Math.sin(t * 23) : 0;
  const xe = 9 * (s.lx + idleX * (1 - s.writing)) * L, Se = (6 * (s.ly + idleY * (1 - s.writing)) + s.eyeY) * L;
  const wr = s.writing && !red ? Math.max(0, Math.sin(t * 9)) * 3 : 0;
  const ew = W(90, 26 * s.eyeW, L), eh = 58 * (1 + 0.3 * level) * s.eyeH * (0.15 + 0.85 * blink), rx = W(5, 13, L);
  set("el", "transform", `translate(${(W(45, 52, L) + xe).toFixed(2)} ${(W(20, 56, L) + Se).toFixed(2)})`);
  set("er", "transform", `translate(${(W(45, 108, L) + xe).toFixed(2)} ${(W(70, 56, L) + Se).toFixed(2)})`);
  rect(set, "el", ew, W(40, eh * s.eyeL, L), null, null, rx);
  rect(set, "er", ew, W(40, eh * s.eyeR, L), null, null, rx);
  const B = W(40, 15, L), H = s.smile, Te = W(140, 80 + xe * 0.6, L), U = W(140, 128 + Se * 0.5 + wr - Math.min(0, H) * 0.25, L);
  const Ee = W(80, Math.max(6, 30 + 8 * level + s.mouth), L);
  set("al", "transform", `translate(${Te.toFixed(2)} ${U.toFixed(2)}) rotate(${W(0, H, L).toFixed(2)})`);
  set("ar", "transform", `translate(${Te.toFixed(2)} ${U.toFixed(2)}) rotate(${W(-90, -H, L).toFixed(2)})`);
  rect(set, "sl", Ee + B, B, -Ee - B / 2, -B / 2, W(5, B / 2, L));
  rect(set, "sr", Ee + B, B, -B / 2, -B / 2, W(5, B / 2, L));
  const wob = red ? 1 : W(1, Math.sin(t * 5), s.wobble), sh = s.shake && !red ? Math.sin(t * 42) * 3 * s.shake : 0;
  const hop = s.hop > 0 && !red ? -Math.sin(Math.min(1, (t - s.hopT) / HOP) * Math.PI) * 14 * s.hop : 0;
  set("b", "transform", `translate(${(80 + sh).toFixed(2)} ${(80 + hop).toFixed(2)}) rotate(${(s.tilt * wob * L).toFixed(2)}) translate(-80 -80)`);
}

/** How long a face at rest waits for its next small move, in milliseconds. */
const REST = 160;
let frame = 0, rest: ReturnType<typeof setTimeout> | 0 = 0, rested = false;
function wake() {
  if (rest) clearTimeout(rest);
  rest = 0;
  frame ||= requestAnimationFrame(step);
}

function step(now: number) {
  const t = now / 1000;
  let busy = false, next = REST;
  for (const [el, { s, mood, look, seen, set }] of live) {
    if (!seen) continue;
    const m = target(mood()), tg = { ...m };
    if (look) follow(el, tg, now);
    // After a rest the first frame is as long as any other, so nothing jumps.
    const dt = Math.min(rested ? 0.017 : 0.05, t - (s.last || t));
    s.last = t;
    s.waves = m.wobble ? s.waves - dt : WAVES;
    if (s.waves <= 0) tg.wobble = 0;
    const k = still.matches ? 1 : 1 - Math.exp(-dt * 9);
    let off = false;
    for (const p of KEYS) {
      s[p] += (tg[p] - s[p]) * k;
      if (Math.abs(tg[p] - s[p]) > 0.004) off = true;
      else s[p] = tg[p];
    }
    draw(set, s, t);
    if (still.matches) continue;
    busy ||= off || !!(m.listen || m.writing || tg.wobble || m.shake) || t >= s.blinkAt || t - s.hopT < HOP;
    next = Math.min(next, (s.blinkAt - t) * 1000);
  }
  frame = 0;
  rested = !busy;
  if (!live.size) return;
  if (busy) frame = requestAnimationFrame(step);
  else rest = setTimeout(wake, next);
}

const sight = typeof IntersectionObserver === "undefined" ? undefined : new IntersectionObserver((all) => {
  for (const o of all) {
    const e = live.get(o.target as SVGSVGElement);
    if (e) e.seen = o.isIntersecting;
  }
  wake();
});

/** Svelte action: animates one mascot svg toward the mood the getter gives. */
export function animate(el: SVGSVGElement, mood: () => Mood) {
  const start = mood() === "logo" ? "logo" : "neutral";
  live.set(el, { s: { ...target(start), seed: Math.random() * 6, blinkAt: 1 + Math.random() * 3, waves: WAVES, hop: 0, hopT: -1, last: 0 }, mood, look: false, seen: true, set: parts(el) });
  sight?.observe(el);
  wake();
  return {
    update(next: () => Mood) {
      const e = live.get(el);
      if (e) e.mood = next;
      wake();
    },
    destroy() {
      live.delete(el);
      sight?.unobserve(el);
    },
  };
}

/** Svelte action beside animate: the eyes follow the pointer while it is on. */
export function watch(el: SVGSVGElement, on: boolean) {
  const set = (look: boolean) => {
    const e = live.get(el);
    if (e) e.look = look;
    wake();
  };
  set(on);
  return { update: set };
}

/** A little hop, for a tap on the mascot. */
export function hop(el: SVGSVGElement) {
  const e = live.get(el);
  if (!e) return;
  e.s.hop = 1;
  e.s.hopT = performance.now() / 1000;
  e.s.face = Math.min(e.s.face, 0.4);
  wake();
}
