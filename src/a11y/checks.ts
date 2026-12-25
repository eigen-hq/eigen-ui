// What the accessibility tests of every interface look for on a page, against
// WCAG 2.2 A and AA. An automatic checker (axe) does the bulk; what it cannot
// see is checked here by looking at the page as a person meets it: its pixels,
// its width, the Tab key. Only for tests: nothing an interface ships imports it.
import AxeBuilder from "@axe-core/playwright";
import type { Page, TestInfo } from "@playwright/test";
import { FRAME, gather, words, type Finding, type Serious } from "./judge.js";

// axe's problems in plain words; one that is missing here is said in axe's own.
const AXE: Record<string, string> = {
  "aria-allowed-attr": "Says something to a screen reader that does not fit what it is",
  "aria-input-field-name": "A field has no name",
  "aria-prohibited-attr": "Has a name a screen reader ignores",
  "aria-required-children": "A list or menu without the parts a screen reader expects",
  "aria-required-parent": "A part of a list or menu stands outside of it",
  "aria-toggle-field-name": "A switch has no name",
  "button-name": "A button has no name",
  "color-contrast": "Text is too pale to read",
  "empty-heading": "A heading says nothing",
  "heading-order": "A heading skips a level",
  "landmark-one-main": "The page does not say where its content is",
  "landmark-unique": "Two regions of the page cannot be told apart",
  "page-has-heading-one": "The page has no main heading",
  "definition-list": "A list of terms is put together wrong",
  "image-alt": "A picture has no words",
  label: "A field has no name",
  "label-content-name-mismatch": "Voice control may not find it by the words one sees",
  "link-in-text-block": "A link looks like the text around it",
  "link-name": "A link has no name",
  list: "A list is put together wrong",
  listitem: "A line of a list stands outside of it",
  "nested-interactive": "A button inside a button: screen readers skip the inner one",
  "role-img-alt": "A picture has no words",
  "scrollable-region-focusable": "Cannot be scrolled with the keyboard",
  "select-name": "A choice has no name",
  "summary-name": "Something to unfold has no name",
  "svg-img-alt": "A picture has no words",
  "target-size": "Too small to hit with a finger (under 24 pixels)",
};
// What axe cannot see. The WCAG criterion is in brackets.
const OWN = {
  "picture-words": ["serious", "A drawn picture has no words", "Give the box around the canvas role=img and an aria-label that says what the picture says (1.1.1)."],
  "mouse-only": ["serious", "Looks like something to press, but no key reaches it", "Make it a button or a link, so Tab reaches it and Enter presses it; if it does nothing, take the pointer cursor away (2.1.1)."],
  "hover-only": ["serious", "Shows only under a mouse pointer", "Show it on touch screens and when the keyboard reaches it: @media (hover: none) and :focus-within (2.1.1)."],
  "cut-off-narrow": ["serious", "Cut off on a narrow screen (320 pixels, or 400 % zoom)", "Let it wrap or shrink: min-width: 0, flex-wrap, overflow-wrap: anywhere (1.4.10)."],
  "cut-off-large": ["serious", "Cut off or covered with larger text (150 % and 200 %)", "Let it wrap or grow instead of a fixed width (1.4.4)."],
  "cut-off-spacing": ["serious", "Cut off once a person gives text more room", "Let it wrap or grow: no fixed height, no fixed width around words (1.4.12)."],
  "field-unseen": ["serious", "One does not see where to fill in or what is switched", "Give it an edge of 3:1, var(--edge) of @cell/ui (1.4.11)."],
  "wrong-language": ["serious", "A screen reader reads it in the wrong language", "Set lang on the html element to the language of the words (3.1.1)."],
  "focus-unseen": ["serious", "One does not see that the keyboard is here", "Show :focus-visible, such as outline: 2px solid var(--focus) (2.4.7)."],
  "focus-hidden": ["serious", "The keyboard lands on something that is not on the screen", "Take it out of the way while it is hidden (inert, or visibility: hidden), or show it on focus (2.4.7)."],
  "focus-covered": ["serious", "The keyboard lands under something that covers it", "Keep room for what is fixed: scroll-padding (2.4.11)."],
  trapped: ["critical", "The keyboard gets stuck", "Let Tab go on to the next element (2.1.2)."],
  moves: ["moderate", "Moves although the person asked for no motion", "Stand still with prefers-reduced-motion (2.2.2, 2.3.3)."],
  "same-title": ["serious", "The browser tab says the same on every page", "Set document.title with the page's name (2.4.2)."],
  "not-by-keyboard": ["critical", "The keyboard does not get there", "Make it reachable with Tab and pressable with Enter (2.1.1)."],
  "focus-lost": ["serious", "The keyboard is thrown back to the top of the page", "Put the focus on what took its place (2.4.3)."],
  "focus-stays-behind": ["serious", "It opens, but the keyboard stays behind it", "Put the focus into it when it opens (2.4.3)."],
  "leaves-dialog": ["moderate", "Tab leaves it for the page behind it", "Keep Tab inside while it is open: the dialog action of @cell/ui/keyboard (2.4.3)."],
  "no-escape": ["serious", "Escape does not close it", "Close it on Escape (2.1.2)."],
} satisfies Record<string, [Serious, string, string]>;
export type Rule = keyof typeof OWN;

declare global {
  interface Window {
    /** Helpers inside the page, put there before it loads. */
    a11y: {
      name(el: Element): string;
      example(el: Element): string;
      inFrame(el: Element): boolean;
      seen(el: Element): boolean;
      walk: { on?: Element; look?: string; parts?: number; been: Set<Element>; same: Element[] };
    };
  }
}

/** Where a place in the page is, and how it looks in the source. */
type At = { name: string; example: string; frame: boolean };
// axe wants the very words one sees in the name; "Meet: 17 people" for a
// logo and 17 is what voice control needs, so this is no more than a hint.
const ALSO = ["empty-heading", "heading-order", "landmark-one-main", "landmark-unique", "page-has-heading-one"]; // how a screen reader gets around; axe does not count them as WCAG
const MILD: Record<string, Serious> = { "label-content-name-mismatch": "moderate" };
// The letter in an app's icon stands for its logo, which has no contrast to keep (1.4.3).
const LOGO = "[data-icon]";

// Runs in the page. Names leave out what a build makes up (svelte-x1y2), so
// the list of known problems survives a change of styles.
function helpers() {
  const own = (e: Element) => [...e.classList].filter((c) => !c.startsWith("svelte-"));
  const FOCUS = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"])';
  window.a11y = {
    name(el) {
      const parts: string[] = [];
      for (let e: Element | null = el, classed = 0; e && e !== document.body && classed < 2 && parts.length < 5; e = e.parentElement) {
        parts.unshift(e.tagName.toLowerCase() + own(e).map((c) => `.${c}`).join(""));
        if (own(e).length) classed++;
      }
      return parts.join(" > ");
    },
    example: (el) => `<${el.tagName.toLowerCase()}${[...el.attributes].filter((a) => /^(aria-|role|title|href|type|name|placeholder)/.test(a.name)).map((a) => ` ${a.name}="${a.value.slice(0, 60)}"`).join("")}> ${(el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 60)}`.trim(),
    inFrame: (el) => !el.closest("main, [role=dialog]"),
    seen(el) {
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    },
    walk: { been: new Set(), same: [] },
  };
  Object.assign(window.a11y, { FOCUS });
}

/** What a test found on one place; the report reads it from the test's attachment. */
export class Found {
  private found: Finding[] = [];
  /** Texts whose contrast nobody could measure. */
  unsure: string[] = [];
  private readonly place: string;
  constructor(place: string) {
    this.place = place;
  }
  add(rule: string, at: At, words?: { serious: Serious; problem: string; fix: string }) {
    const [serious, problem, fix] = words ? [words.serious, words.problem, words.fix] : OWN[rule as Rule];
    this.found.push({ page: at.frame ? FRAME : this.place, rule, problem, serious, element: at.name, example: at.example, fix });
  }
  lost(at: At) {
    this.unsure.push(`${at.frame ? FRAME : this.place}: ${at.name}`);
  }
  /** A problem of the page as a whole, or of one thing that is named here. */
  say(rule: Rule, name: string, frame = false) {
    this.add(rule, { name, example: "", frame });
  }
  all = () => this.found;
  /** What was found, in words. */
  list = () => gather(this.found).map(words);
  /** For a reporter that gathers the findings of all tests. */
  save = (info: TestInfo) => info.attach("a11y", { contentType: "application/json", body: JSON.stringify({ found: this.found, unsure: this.unsure }) });
}

/** Until nothing came or went in the page for a moment; a page that writes all the time is taken as it is. */
export const calm = (page: Page, quiet = 300) =>
  page.evaluate(
    (quiet) =>
      new Promise<void>((done) => {
        const end = () => (watch.disconnect(), clearTimeout(soon), clearTimeout(late), done());
        let soon = setTimeout(end, quiet);
        const late = setTimeout(end, 3000);
        const watch = new MutationObserver(() => (clearTimeout(soon), (soon = setTimeout(end, quiet))));
        watch.observe(document, { childList: true, subtree: true, characterData: true });
      }),
    quiet,
  );

// The agent's face blinks now and then: no two pictures would be the same.
const EYES = "[data-p=el], [data-p=er] { visibility: hidden }";

export type Place = {
  /** What people call it; the findings name it. */
  name: string;
  path: string;
  /** The page as a document of its own instead of one a server gives. */
  html?: string;
  /** A selector that is there once the page says what it has to say. */
  ready?: string;
  /** Words of the headline that mean the page did not open. */
  failed?: RegExp;
};
/** Before the first page of a way through several: what look() needs is then on every one. */
export const prepare = (page: Page) => page.addInitScript(helpers);

/** Opens a page and waits until it says what it has to say. An empty page or the wrong one has no problems, so it is an error. */
export async function visit(page: Page, place: Place) {
  await prepare(page);
  // The tone follows the device, so a test can change it in place.
  await page.addInitScript(() => localStorage.getItem("cell.look") ?? localStorage.setItem("cell.look", JSON.stringify({ mode: "system" })));
  await page.emulateMedia({ colorScheme: "dark" });
  if (place.html) await page.route("**" + place.path, (r) => r.fulfill({ contentType: "text/html", body: place.html }));
  await page.goto(place.path);
  const headline = page.locator(place.ready ?? "h1:not([aria-busy=true])").first();
  await headline.waitFor({ timeout: 30_000 });
  await page.waitForFunction(() => !document.querySelector("main [data-waiting]"), null, { timeout: 30_000 });
  const says = await headline.innerText();
  if (place.failed?.test(says)) throw new Error(`${place.path} says "${says}": the page did not open, so nothing is known about it`);
  await calm(page);
}

/** axe on the whole page or on what opened over it, in the tone the page has now. */
export async function checker(page: Page, found: Found, scope: string | undefined, tone: string, onlyColors: boolean) {
  const axe = new AxeBuilder({ page });
  if (scope) axe.include(scope);
  // What differs between the tones is color alone.
  if (onlyColors) axe.withRules(["color-contrast", "link-in-text-block"]);
  else axe.options({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"] }, rules: Object.fromEntries(ALSO.filter((r) => !scope || r !== "page-has-heading-one").map((r) => [r, { enabled: true }])) });
  const { violations, incomplete } = await axe.analyze();
  for (const v of violations)
    for (const n of v.nodes) {
      const selector = String(n.target[0]), color = v.id === "color-contrast";
      if (color && (await page.locator(selector).first().evaluate((e, logo) => !!e.closest(logo), LOGO))) continue;
      if (v.id === "label-content-name-mismatch" && (await sayable(page, selector))) continue;
      const at = await where(page, selector);
      found.add(v.id, color ? { ...at, name: `${tone}: ${at.name}` } : at, { serious: MILD[v.id] ?? v.impact ?? "serious", problem: AXE[v.id] ?? v.help, fix: color ? pale(n.any[0]?.data?.contrastRatio, n.any[0]?.data?.expectedContrastRatio) : `${n.any[0]?.message ?? n.all[0]?.message ?? n.none[0]?.message ?? v.help}. ${v.helpUrl.split("?")[0]}` });
    }
  await contrast(page, found, tone, incomplete.filter((v) => v.id === "color-contrast").flatMap((v) => v.nodes.map((n) => String(n.target[0]))));
}
/** Whether the words one sees are in the name after all: axe also counts letters that are a picture (aria-hidden) and words cut short with "…". */
const sayable = (page: Page, selector: string) =>
  page.evaluate((s) => {
    const el = document.querySelector(s), split = (t: string) => t.toLowerCase().split(/[^\p{L}\p{N}…]+/u).filter(Boolean);
    if (!el?.hasAttribute("aria-label")) return false;
    const name = split(el.getAttribute("aria-label")!), texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const hidden = texts.currentNode.parentElement!.closest("[aria-hidden=true]");
      if (hidden && el.contains(hidden)) continue;
      if (!split(texts.currentNode.textContent!).every((w) => (w.endsWith("…") ? name.some((n) => n.startsWith(w.slice(0, -1))) : name.includes(w)))) return false;
    }
    return true;
  }, selector);
const pale = (is?: number, needs?: number | string) => `Contrast is ${is ?? "too low"}, ${String(needs ?? 4.5).replace(":1", "")} is needed: a stronger ink (1.4.3).`;
const where = (page: Page, selector: string) =>
  page.evaluate((s): At => {
    const el = document.querySelector(s);
    return el ? { name: window.a11y.name(el), example: window.a11y.example(el), frame: window.a11y.inFrame(el) } : { name: s.replace(/\.svelte-\w+/g, ""), example: "", frame: false };
  }, selector);

const INK = "*, *::before, *::after, *::placeholder { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important } svg text, svg tspan { fill: transparent !important; stroke: none !important } [data-painted] { background: none !important }";
/** The ink of words painted with a gradient, as a box where the words are. */
const PAINT = "[data-painted] { background-clip: border-box !important; -webkit-background-clip: border-box !important }";
/** Pictures of the page without its words. */
async function wordless<T>(page: Page, then: () => Promise<T>) {
  const style = await page.addStyleTag({ content: INK });
  try {
    return await then();
  } finally {
    await style.evaluate((e) => (e as Element).remove());
  }
}

/**
 * Light lies behind nearly every text of our interfaces, and there axe gives up
 * on contrast. So those are measured: the text's ink against the pixels
 * behind it, half of them at least.
 */
async function contrast(page: Page, found: Found, tone: string, selectors: string[]) {
  const texts = await page.evaluate(({ selectors, LOGO }) => {
    // What scrolls shows its middle: past its edge a text is not there, and where it fades out it is on its way.
    const views = (el: Element) => {
      const found: { top: number; bottom: number }[] = [];
      for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
        const cs = getComputedStyle(e), box = e.getBoundingClientRect(), fades = cs.maskImage !== "none" ? 32 : 0;
        if (/auto|scroll/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1) found.push({ top: box.top + (e.scrollTop > 1 ? fades : 0), bottom: box.bottom - (e.scrollTop + e.clientHeight < e.scrollHeight - 1 ? fades : 0) });
      }
      return found;
    };
    const rects = (el: Element) => {
      const inside = views(el);
      const ranges = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim()).flatMap((n) => {
        const r = document.createRange();
        r.selectNodeContents(n);
        return [...r.getClientRects()];
      });
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) ranges.push(el.getBoundingClientRect());
      return ranges
        .filter((q) => q.width > 2 && q.height > 2 && q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth)
        .filter((q) => inside.every((v) => q.top >= v.top && q.bottom <= v.bottom))
        .filter((q) => {
          const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
          return hit && (el.contains(hit) || hit.contains(el));
        })
        .map((q) => [q.left, q.top, q.width, q.height] as const);
    };
    return selectors.flatMap((s) => {
      const el = document.querySelector(s);
      if (!el || el.closest(LOGO)) return [];
      const empty = (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && !el.value;
      const cs = getComputedStyle(el, empty ? "::placeholder" : undefined), size = parseFloat(cs.fontSize);
      let opacity = 1;
      for (let e: Element | null = el; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity);
      const painted = getComputedStyle(el).backgroundClip === "text"; // its ink is a gradient
      el.toggleAttribute("data-painted", painted);
      return [{ painted, ink: el instanceof SVGElement ? cs.fill : cs.webkitTextFillColor, opacity, needs: size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700) ? 3 : 4.5, rects: rects(el), at: { name: window.a11y.name(el), example: window.a11y.example(el), frame: window.a11y.inFrame(el) } }];
    });
  }, { selectors, LOGO });
  for (const t of texts) if (!t.rects.length) found.lost(t.at);
  const seen = texts.filter((t) => t.rects.length);
  if (!seen.length) return;
  const shoot = async () => (await page.screenshot({ scale: "css" })).toString("base64");
  const png = await wordless(page, shoot);
  let paint = "";
  if (seen.some((t) => t.painted)) {
    const style = await page.addStyleTag({ content: PAINT });
    paint = await shoot();
    await style.evaluate((e) => (e as Element).remove());
  }
  await page.evaluate(() => document.querySelectorAll("[data-painted]").forEach((e) => e.removeAttribute("data-painted")));
  const ratios = await page.evaluate(
    async ({ png, paint, seen }) => {
      const open = (b: string) => createImageBitmap(new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], { type: "image/png" }));
      const img = await open(png);
      const draw = (w: number, h: number) => new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
      const shot = draw(img.width, img.height), inks = draw(img.width, img.height), drop = draw(1, 1);
      shot.drawImage(img, 0, 0);
      if (paint) inks.drawImage(await open(paint), 0, 0);
      const part = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      const light = (c: number[]) => 0.2126 * part(c[0]!) + 0.7152 * part(c[1]!) + 0.0722 * part(c[2]!);
      return seen.map((t) => {
        drop.clearRect(0, 0, 1, 1);
        drop.fillStyle = t.ink;
        drop.fillRect(0, 0, 1, 1);
        const ink = [...drop.getImageData(0, 0, 1, 1).data], alpha = t.painted ? 1 : (ink[3]! / 255) * t.opacity;
        const all = t.rects.flatMap(([x, y, w, h]) => {
          const cut = (of: typeof shot) => of.getImageData(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))).data;
          const d = cut(shot), p = t.painted ? cut(inks) : undefined;
          return Array.from({ length: Math.ceil(d.length / 28) }, (_, i) => {
            const under = [d[i * 28]!, d[i * 28 + 1]!, d[i * 28 + 2]!];
            const a = light(under), b = light(under.map((u, j) => (p ? p[i * 28 + j]! : ink[j]!) * alpha + u * (1 - alpha)));
            return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          });
        });
        return all.sort((a, b) => a - b)[all.length >> 1]!;
      });
    },
    { png, paint, seen },
  );
  // A pixel has 256 steps: what is this close to enough is enough.
  for (const [i, t] of seen.entries()) if (ratios[i]! < t.needs - 0.1) found.add("color-contrast", { ...t.at, name: `${tone}: ${t.at.name}` }, { serious: "serious", problem: AXE["color-contrast"]!, fix: pale(Number(ratios[i]!.toFixed(1)), t.needs) });
}

/** What looks like something to press but no key reaches, what only a mouse brings up, and pictures without words. */
export async function parts(page: Page, found: Found, scope: string | undefined, touch: boolean) {
  const all = await page.evaluate(
    ({ scope, touch }) => {
      const { name, example, inFrame, seen, FOCUS } = window.a11y as Window["a11y"] & { FOCUS: string };
      const root = document.querySelector(scope ?? "body")!, out: { rule: "mouse-only" | "hover-only" | "picture-words"; at: At }[] = [];
      const say = (rule: (typeof out)[number]["rule"], el: Element) => out.push({ rule, at: { name: name(el), example: example(el), frame: inFrame(el) } });
      const pointer = (e: Element | null) => !!e && getComputedStyle(e).cursor === "pointer";
      // Named by itself or by what it belongs to; the name of the sheet or the section around it says nothing of the picture.
      const NAMED = [":is([role=img], [role=group], [role=button], a, button, input, figure, canvas)"].flatMap((of) => [`${of}[aria-label]:not([aria-label=""])`, `${of}[aria-labelledby]`]).join();
      for (const el of root.querySelectorAll("*")) {
        if (pointer(el) && !pointer(el.parentElement) && seen(el) && !el.closest(`${FOCUS}, label, [disabled]`) && !el.querySelector(FOCUS)) say("mouse-only", el);
        if (touch && el.matches("a[href], button") && !inFrame(el) && !el.closest("[inert], [aria-hidden=true]") && el.getBoundingClientRect().width > 1 && el.checkVisibility({ visibilityProperty: true }) && !el.checkVisibility({ opacityProperty: true })) say("hover-only", el);
        if (el instanceof HTMLCanvasElement && seen(el) && !el.matches(NAMED)) {
          const box = el.parentElement!;
          const beside = [box, box.closest<HTMLElement>("a, button, [role=button]")];
          // A box that is marked as decoration whole, such as a line that joins two things (ds/viz/Thread), leaves the words to what it joins.
          if (box.matches("[aria-hidden=true]")) for (let e = box.parentElement, n = 0; e && n < 3; e = e.parentElement, n++) beside.push(e);
          if (!box.closest(NAMED) && !beside.some((e) => e && (e.innerText?.trim() || e.querySelector(NAMED)))) say("picture-words", el);
        }
      }
      return out;
    },
    { scope, touch },
  );
  for (const x of all) found.add(x.rule, x.at);
}

/**
 * Everything fits. An interface clips what does not, so a scroll bar never
 * tells: each word and button is held against the boxes around it. Fine is
 * what is shortened with "..." on purpose, a row that scrolls such as tabs,
 * and what needs both directions (tables, code, drawings, and a plan that says
 * so: role=region with a name and tabindex=0, so the keyboard scrolls it). A line that lies
 * wholly beyond the edge of its box, or under something else, is a problem
 * only if it showed before: rest is what this said of the page as it was.
 */
export async function fits(page: Page, found: Found, scope: string | undefined, rule: "cut-off-narrow" | "cut-off-large" | "cut-off-spacing", rest: ReadonlySet<string> = new Set()) {
  for (const { at, gone } of await clipped(page, scope)) if (!gone || !rest.has(at.name)) found.add(rule, at);
}
/** The names of what lies beyond the edge of its box, or under something else, already. */
export const folded = async (page: Page, scope?: string): Promise<ReadonlySet<string>> => new Set((await clipped(page, scope)).filter((x) => x.gone).map((x) => x.at.name));
async function clipped(page: Page, scope: string | undefined) {
  await calm(page, 120);
  return page.evaluate((scope) => {
    const { name, example, inFrame, seen } = window.a11y, out = new Map<string, { at: At; gone: boolean }>();
    const turns = document.documentElement.scrollHeight > innerHeight + 1;
    const cut = (el: Element, r: DOMRect): "" | "cut" | "gone" => {
      let reached = false; // what lies further down in a box that scrolls is a turn of the wheel away
      for (let e: Element | null = el; e && e !== document.body && e.id !== "app"; e = e.parentElement) {
        const s = getComputedStyle(e), box = e.getBoundingClientRect();
        // Above its box nothing leads to it, unless the box is scrolled down already.
        if (!reached && s.overflowY !== "visible" && !e.scrollTop && r.top + r.height * 0.3 < box.top) return r.bottom > box.top + 2 ? "cut" : "gone";
        reached ||= /auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1;
        if (!reached && /hidden|clip/.test(s.overflowY) && s.webkitLineClamp === "none" && r.bottom - r.height * 0.3 > box.bottom) return r.top < box.bottom - 2 ? "cut" : "gone";
        if (s.overflowX === "visible" || (r.right <= box.right + 2 && r.left >= box.left - 2)) continue;
        if (s.textOverflow === "ellipsis") return "";
        return /auto|scroll/.test(s.overflowX) && e.clientHeight <= 120 ? "" : "cut";
      }
      if (r.right > innerWidth + 2 || r.left < -2) return "cut";
      // Something else lies on it, and no turn of the wheel brings it out.
      const top = !reached && !turns && document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find((e) => seen(e));
      return top && !top.contains(el) && !el.contains(top) && !top.closest("label")?.contains(el) ? "gone" : "";
    };
    for (const el of document.querySelector(scope ?? "body")!.querySelectorAll("*")) {
      if (el.closest("[aria-hidden=true], [inert], .vh, table, pre, svg, [role=img], [role=region][aria-label][tabindex='0']") || !seen(el)) continue;
      const words = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim()).flatMap((n) => {
        const r = document.createRange();
        r.selectNodeContents(n);
        return [...r.getClientRects()];
      });
      if (el.matches("button, a[href], input, select, textarea")) words.push(el.getBoundingClientRect());
      const how = words.filter((r) => r.width > 2).map((r) => cut(el, r));
      if (how.some(Boolean)) out.set(name(el), { at: { name: name(el), example: example(el), frame: inFrame(el) }, gone: !how.includes("cut") });
    }
    return [...out.values()];
  }, scope);
}

/** Where one fills in, ticks or switches is seen by itself: its edge or its ground stands out from what lies around it. */
export async function fields(page: Page, found: Found, scope: string | undefined, tone: string) {
  const all = await page.evaluate((scope) => {
    const { name, example, inFrame, seen } = window.a11y, out: { at: At; boxes: { x: number; y: number; w: number; h: number }[] }[] = [];
    const FIELD = "input:not([type=hidden], [type=range], [type=file], [type=color], [type=button], [type=submit]), textarea, select, [role=switch], [role=checkbox], [role=textbox]";
    for (const el of document.querySelector(scope ?? "body")!.querySelectorAll<HTMLElement>(FIELD)) {
      if (!seen(el) || el.matches(":disabled, [aria-disabled=true]") || el.closest("[inert], [aria-hidden=true]")) continue;
      // The edge is its own or that of a box around it: one that holds this field and nothing else to fill in, a row at most, or the form it is.
      const boxes: Element[] = [el];
      for (let e = el.parentElement; e && e.querySelectorAll(FIELD).length === 1; e = e.parentElement) {
        const form = e.matches("form, search, [role=search]") && e.clientHeight <= 320;
        if (!form && (e.clientHeight > el.clientHeight + 48 || e.matches("main, section, article, fieldset"))) {
          if (e.closest("form, search, [role=search]")) continue;
          break;
        }
        const s = getComputedStyle(e);
        if (s.backgroundImage !== "none" || s.boxShadow !== "none" || s.borderTopWidth !== "0px" || !/transparent|rgba\(0, 0, 0, 0\)/.test(s.backgroundColor)) boxes.push(e);
      }
      // Something lies over it, or it is not all in view: then this is not the moment to look at it.
      const seenWhole = boxes.map((b) => ({ b, r: b.getBoundingClientRect() })).filter(({ b, r }) => {
        if (r.top < 4 || r.left < 0 || r.bottom > innerHeight - 4 || r.right > innerWidth) return false;
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !!hit && (b.contains(hit) || hit.contains(b));
      });
      if (seenWhole.length === boxes.length) out.push({ at: { name: name(el), example: example(el), frame: inFrame(el) }, boxes: seenWhole.map(({ r }) => ({ x: r.left, y: r.top, w: r.width, h: r.height })) });
    }
    return out;
  }, scope);
  if (!all.length) return;
  const png = (await page.screenshot({ scale: "css" })).toString("base64");
  const seen = await page.evaluate(
    async ({ png, all }) => {
      const img = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: "image/png" }));
      const g = new OffscreenCanvas(img.width, img.height).getContext("2d", { willReadFrequently: true })!;
      g.drawImage(img, 0, 0);
      const part = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      const light = (x: number, y: number) => {
        const [r, gr, b] = g.getImageData(Math.round(x), Math.round(y), 1, 1).data;
        return 0.2126 * part(r!) + 0.7152 * part(gr!) + 0.0722 * part(b!);
      };
      const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const edge = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => {
        // From just outside to a little inside, on the upper and the lower edge at five places: the strongest step, and the usual one of them.
        const steps = [0.3, 0.4, 0.5, 0.6, 0.7].flatMap((k) =>
          [1, -1].map((to) => {
            const px = x + w * k, at = to === 1 ? y : y + h, out = light(px, at - 3 * to);
            return Math.max(...[-1, 0, 1, 2, 3].map((d) => ratio(out, light(px, at + d * to))));
          }),
        );
        return steps.sort((a, b) => a - b)[steps.length >> 1]!;
      };
      return all.map((f) => Math.max(...f.boxes.map(edge)));
    },
    { png, all },
  );
  for (const [i, f] of all.entries()) if (seen[i]! < 2.9) found.add("field-unseen", { ...f.at, name: `${tone}: ${f.at.name}` });
}

/** Two pictures of the page a moment apart are the same one. */
export async function still(page: Page, found: Found) {
  const boxes = await moving(page);
  // Data that came in between is no motion; what moves does it again.
  if (boxes.length && (await moving(page)).length) for (const at of await moving(page)) found.add("moves", at);
}
/** What changes by itself within a moment, words aside: an agent's words may go on. */
export const moving = (page: Page) =>
  wordless(page, async () => {
    const before = await page.screenshot({ scale: "css" });
    await page.waitForTimeout(600);
    const spots = await changed(page, before, await page.screenshot({ scale: "css" }), 8);
    return page.evaluate((spots) => {
      const { name, example, inFrame } = window.a11y, out = new Map<string, At>();
      for (const [x, y] of spots) {
        const el = document.elementFromPoint(x, y);
        if (el) out.set(name(el), { name: name(el), example: example(el), frame: inFrame(el) });
      }
      return [...out.values()];
    }, spots);
  });

/**
 * Where two pictures of the same size differ, looking at every step-th pixel.
 * The browser draws an edge a shade differently now and then: that is none.
 */
async function changed(page: Page, a: Buffer, b: Buffer, step = 1): Promise<[number, number][]> {
  if (a.equals(b)) return [];
  return page.evaluate(
    async ({ shots, step }) => {
      const [a, b] = await Promise.all(
        shots.map(async (png) => {
          const img = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: "image/png" }));
          const g = new OffscreenCanvas(img.width, img.height).getContext("2d", { willReadFrequently: true })!;
          g.drawImage(img, 0, 0);
          return g.getImageData(0, 0, img.width, img.height);
        }),
      );
      const out: [number, number][] = [];
      for (let y = step >> 1; y < a!.height; y += step)
        for (let x = step >> 1; x < a!.width; x += step) {
          const i = (y * a!.width + x) * 4;
          if ([0, 1, 2].some((k) => Math.abs(a!.data[i + k]! - b!.data[i + k]!) >= 24)) out.push([x, y]);
        }
      return out;
    },
    { shots: [a.toString("base64"), b.toString("base64")], step },
  );
}

/** Goes through the whole page with Tab: each stop is on the screen and shows that it has the keyboard, and none keeps it. */
export async function walk(page: Page, found: Found) {
  const MOST = 800;
  for (let i = 0; ; i++) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate((): { end?: boolean; trapped?: At; hidden?: At; covered?: At; box?: { x: number; y: number; width: number; height: number } } => {
      const { walk: w, name, example, inFrame, seen } = window.a11y;
      const say = (el: Element): At => ({ name: name(el), example: example(el), frame: inFrame(el) });
      // How it looks, with what lies around and inside it: some show the focus on their frame.
      const look = (el: Element) => {
        const near = [el, ...[...el.querySelectorAll("*")].slice(0, 12)];
        for (let e = el.parentElement, n = 0; e && n < 3; e = e.parentElement, n++) near.push(e, ...(n ? [] : [...e.children].slice(0, 8)));
        return near
          .flatMap((e) => [undefined, "::before", "::after"].map((p) => getComputedStyle(e, p)))
          .map((s) => [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor, s.backgroundImage, s.color, s.textDecorationLine, s.opacity, s.transform, s.scale, s.translate, s.filter, s.stroke, s.strokeWidth, s.fill, s.content].join())
          .join();
      };
      const on = document.activeElement;
      // In a field the caret shows where the keyboard is.
      if (w.on?.isConnected && w.on !== on && !w.on.matches("textarea, input:not([type=range], [type=checkbox], [type=radio], [type=file], [type=color])") && look(w.on) === w.look) w.same.push(w.on);
      if (!on || on === document.body) return { end: true };
      // A date is filled in part by part: day, month and year are stops of their own in one field.
      if (w.on === on && on.matches("[type=date], [type=time], [type=datetime-local], [type=month], [type=week]") && (w.parts = (w.parts ?? 0) + 1) < 8) return {};
      if (w.on === on) return { end: true, trapped: say(on) };
      w.parts = 0;
      if (w.been.has(on)) return { end: true, ...(on === [...w.been][0] ? {} : { trapped: say(on) }) };
      w.been.add(on);
      w.on = on;
      w.look = look(on);
      const r = on.getBoundingClientRect();
      // An input one does not see is drawn by something else beside it, which the comparison above looks at.
      if ((!seen(on) && !(on instanceof HTMLInputElement)) || r.right <= 0 || r.left >= innerWidth) return { hidden: say(on) };
      const hits = [[0.5, 0.5], [0.1, 0.2], [0.9, 0.2], [0.1, 0.8], [0.9, 0.8]].map(([x, y]) => document.elementFromPoint(r.left + r.width * x!, r.top + r.height * y!)).filter((h) => h !== null);
      const drawn = seen(on) ? on : on.parentElement!;
      if (hits.length && hits.every((h) => !drawn.contains(h) && !h.contains(on))) return { covered: say(on), box: { x: Math.max(0, r.left), y: Math.max(0, r.top), width: r.width, height: r.height } };
      return {};
    });
    if (stop.trapped) found.add("trapped", stop.trapped);
    if (stop.hidden) found.add("focus-hidden", stop.hidden);
    if (stop.covered) {
      // Something lies over it, but maybe nothing one sees: then painting it shows.
      const bare = await page.screenshot({ clip: stop.box });
      const paint = await page.addStyleTag({ content: ":focus { background: red !important; outline: 4px solid red !important; outline-offset: -4px !important }" });
      const painted = await page.screenshot({ clip: stop.box });
      await paint.evaluate((e) => (e as Element).remove());
      if (!(await changed(page, bare, painted)).length) found.add("focus-covered", stop.covered);
    }
    if (stop.end) break;
    if (i > MOST) throw new Error(`the page has more than ${MOST} stops for the Tab key`);
  }
  // Styles say it looks the same with and without the keyboard; the pixels decide.
  const same = await page.evaluateHandle(() => window.a11y.walk.same);
  for (const handle of (await same.getProperties()).values()) {
    const el = handle.asElement();
    if (!el) continue;
    const at = await el.evaluate((e, focus): At & { box?: { x: number; y: number; width: number; height: number } } => {
      (e as HTMLElement).focus({ focusVisible: focus } as FocusOptions);
      const r = e.getBoundingClientRect(), x = Math.max(0, r.left - 8), y = Math.max(0, r.top - 8);
      const box = { x, y, width: Math.min(innerWidth, r.right + 8) - x, height: Math.min(innerHeight, r.bottom + 8) - y };
      return { name: window.a11y.name(e), example: window.a11y.example(e), frame: window.a11y.inFrame(e), box: box.width > 1 && box.height > 1 ? box : undefined };
    }, true);
    if (!at.box) continue;
    const on = await page.screenshot({ clip: at.box });
    await el.evaluate((e) => (e as HTMLElement).blur());
    if (!(await changed(page, on, await page.screenshot({ clip: at.box }))).length) found.add("focus-unseen", at);
  }
}

/** How a page is looked at. */
export type How = {
  /** Only this part of it, such as what opened over it. */
  scope?: string;
  /** On a touch screen: no widths and no Tab key. */
  phone?: boolean;
  /** The language of its words. */
  lang?: string;
  /** Goes through the page with Tab. Off for what opens over a page, which has a test of its own. */
  tab?: boolean;
  /** Motion is looked for: only where nothing is under way. */
  still?: boolean;
};
const ROOM = "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important } p { margin-bottom: 2em !important }";

/** Larger letters, as set in the browser: every size of the type hangs on it (base.css), and so do the widths in em at which a page changes its layout. */
async function letters(page: Page, times: number) {
  const browser = await page.context().newCDPSession(page).catch(() => undefined);
  if (browser) await browser.send("Page.setFontSizes", { fontSizes: { standard: 16 * times, fixed: Math.round(13 * times) } });
  else await page.evaluate((x) => (document.documentElement.style.fontSize = x === 1 ? "" : `${x * 100}%`), times);
  // A script of the page that asks matchMedia hears of it only with the next change of the window.
  const size = page.viewportSize()!;
  await page.setViewportSize({ ...size, height: size.height + 1 });
  await page.setViewportSize(size);
}

async function large(page: Page, found: Found, scope: string | undefined, rest: ReadonlySet<string>, ...sizes: number[]) {
  for (const times of sizes) {
    await letters(page, times);
    await fits(page, found, scope, "cut-off-large", rest);
  }
  await letters(page, 1);
}

/** Everything these tests know, on a page that is open: both tones, narrow, with large text and more room in it, and by keyboard. */
export async function look(page: Page, found: Found, { scope, phone = false, lang, tab = !scope, still: rests = !scope && !phone }: How = {}) {
  const size = page.viewportSize()!;
  await page.addStyleTag({ content: EYES });
  if (rests) await still(page, found);
  if (lang) {
    const says = await page.evaluate(() => document.documentElement.lang);
    if (says.split("-")[0] !== lang) found.say("wrong-language", `lang="${says}", the words are ${lang}`, true);
  }
  // As tall as the page: all of it is on the screen, pictures too, and can be looked at.
  const tall = await page.evaluate(() => Math.min(9000, document.documentElement.scrollHeight));
  if (tall > size.height) await page.setViewportSize({ ...size, height: tall });
  await calm(page);
  await checker(page, found, scope, "dark", false);
  await parts(page, found, scope, phone);
  await fields(page, found, scope, "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await calm(page, 120);
  await checker(page, found, scope, "light", true);
  await fields(page, found, scope, "light");
  if (!phone) {
    const rest = await folded(page, scope);
    await page.setViewportSize({ width: 320, height: 800 });
    await fits(page, found, scope, "cut-off-narrow", rest);
    await page.setViewportSize(size);
    await large(page, found, scope, rest, 1.5, 2);
    const room = await page.addStyleTag({ content: ROOM });
    await fits(page, found, scope, "cut-off-spacing", rest);
    await room.evaluate((e) => (e as Element).remove());
  } else await large(page, found, scope, await folded(page, scope), 1.5);
  await page.setViewportSize(size);
  if (tab) {
    await calm(page, 120);
    await walk(page, found);
  }
  await page.emulateMedia({ colorScheme: "dark" });
}

/** For an interface without a report of its own: what is wrong, in words, for expect(...).toEqual([]). */
export async function audit(page: Page, place: Place, how: How & { /** Opens what lies over the page. */ open?: (page: Page) => Promise<unknown> } = {}): Promise<string[]> {
  const found = new Found(place.name);
  await visit(page, place);
  if (how.open) {
    await how.open(page);
    await page.locator(how.scope ?? "[role=dialog]").first().waitFor();
    await calm(page);
  }
  await look(page, found, how.open ? { scope: "[role=dialog]", ...how } : how);
  return found.list();
}
