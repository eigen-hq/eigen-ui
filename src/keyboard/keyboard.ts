// What a keyboard and a screen reader expect of every interface, in one
// place: what opens takes the keyboard and gives it back, a menu and a choice
// are walked with the arrow keys, and what happens without a new page is said.

const PRESS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [contenteditable]';
const CAN = `${PRESS}, [tabindex]`;
const stops = (box: HTMLElement) => [...box.querySelectorAll<HTMLElement>(CAN)].filter((x) => x.tabIndex >= 0 && seen(x));
const seen = (x: Element) => x.checkVisibility({ visibilityProperty: true }) && !x.closest("[inert]");
/** Where a page begins: at its heading, and while it has none at itself. Some screen readers read out everything in a page that gets the keyboard. */
function top() {
  const page = document.querySelector<HTMLElement>("main[tabindex]") ?? document.querySelector("main");
  if (page && !page.hasAttribute("tabindex")) page.tabIndex = -1;
  const head = [...(page?.querySelectorAll<HTMLElement>("h1") ?? [])].find((x) => !x.closest("[aria-busy=true]") && seen(x));
  if (head && head.tabIndex < 0) head.tabIndex = -1;
  return head ?? page;
}
/** The way past what stands before every page: the keyboard goes to where the page begins. */
export const skip = () => top()?.focus();
/** Which button opened the menu something was picked in: the menu is gone by then. */
const opener = new WeakMap<Element, Element>();

function giveBack(box: HTMLElement, from: Element | null) {
  // Someone who went on elsewhere meanwhile stays there.
  const at = document.activeElement;
  if (at && at !== document.body && !box.contains(at)) return;
  const to = from?.isConnected && from !== document.body ? from : top();
  if (to instanceof HTMLElement || to instanceof SVGElement) to.focus({ preventScroll: true });
}

/**
 * Svelte action for what opens over the page: it takes the keyboard, keeps it
 * while it is open and gives it back to what opened it. It starts at a field
 * with data-first, or else at its heading: a screen reader says which dialog
 * this is and goes on from its top, where on the box itself some of them read
 * out everything in it as one word. Without either the element needs
 * tabindex="-1". loose: the page behind stays in use.
 */
export function dialog(box: HTMLElement, loose = false) {
  const at = document.activeElement, menu = at?.closest("[role=menu]"), from = (menu && opener.get(menu)) ?? at;
  const head = [...box.querySelectorAll<HTMLElement>("h1, h2, h3")].find((x) => x.checkVisibility({ visibilityProperty: true }));
  const first = box.querySelector<HTMLElement>("[data-first]") ?? head ?? box;
  if (first === head && first.tabIndex < 0) first.tabIndex = -1;
  first.focus({ preventScroll: true });
  const tab = (e: KeyboardEvent) => {
    if (e.key !== "Tab" || e.defaultPrevented) return;
    const all = stops(box), last = all.at(-1), on = document.activeElement;
    if (!last) return e.preventDefault();
    // Back from where it started, before its first stop, is round the other way.
    const top = on === all[0] || (!!on && !all.includes(on as HTMLElement) && !(all[0]!.compareDocumentPosition(on) & Node.DOCUMENT_POSITION_FOLLOWING));
    const to = e.shiftKey ? (top ? last : undefined) : on === last ? all[0] : undefined;
    if (to) (e.preventDefault(), to.focus());
  };
  if (!loose) {
    box.setAttribute("aria-modal", "true");
    box.addEventListener("keydown", tab);
  }
  return { destroy: () => giveBack(box, from) };
}

/** Svelte action: what took the place of the button just pressed takes the keyboard and is read out; a form does at its first field. */
export function arrived(el: HTMLElement) {
  if (!gone()) return;
  const field = el.matches("form") ? stops(el)[0] : undefined;
  const picked = field?.matches("[type=radio]") && [...el.querySelectorAll<HTMLInputElement>("[type=radio]:checked")].find((x) => x.name === (field as HTMLInputElement).name);
  // Pressed again at once: what came first is gone already, and holds no place for what comes now.
  if (!next?.isConnected) next = undefined;
  next ??= picked || field || el;
  soon();
}
/**
 * The keyboard goes there. A box that is no button says what stands in it,
 * such as "Done", as its name for as long as it has the keyboard: without one
 * a screen reader says nothing, or all of it as one word, and again whenever
 * something in it changes.
 */
function take(el: HTMLElement, about: Element = el) {
  const box = el.tabIndex < 0 && !el.matches(PRESS);
  if (box) el.tabIndex = -1;
  const named = el.matches("[aria-label], [aria-labelledby]");
  // News that just came up in it is what one waits for: once, as the name.
  const came = box && !named && Date.now() - lately < 1000 && (fresh.el ? el.contains(fresh.el) : words(el).includes(fresh.text)) ? fresh.text : "";
  if (came) clearTimeout(again);
  const text = came || (!box || el.matches("main, h1") ? "" : gist(words(about).length <= 160 ? about : el));
  if (text && !named) {
    // A name belongs to something, and these are nothing yet.
    const role = !el.hasAttribute("role") && el.matches("div, span, p, b, strong, small");
    if (role) el.setAttribute("role", "group");
    el.setAttribute("aria-label", brief(text));
    el.addEventListener("blur", () => (el.removeAttribute("aria-label"), role && el.removeAttribute("role")), { once: true });
  }
  el.focus({ preventScroll: true });
  // A whole section is no answer, a live region speaks for itself, and the page may have said it better.
  if (named && text && text.length <= 160 && !el.closest(LIVE) && !about.querySelector(LIVE) && Date.now() - lately > 1000) tell(text);
}
/** What it says, without the names of what one can press in it, which come up on the way on, and without a line of news, which speaks for itself; all of it when nothing else is in it. */
const gist = (el: Element) => words(el, `${HIDDEN}, label, ${WAYS}, ${LIVE}`) || words(el, `${HIDDEN}, ${WAYS}`) || words(el);
/** As many of its sentences as one listens to; the rest is there to read. */
function brief(text: string) {
  if (text.length <= 160) return text;
  const start = text.slice(0, 160), end = Math.max(...[". ", "? ", "! ", ": "].map((x) => start.lastIndexOf(x)));
  return end > 20 ? start.slice(0, end + 1) : `${start.slice(0, start.lastIndexOf(" "))} …`;
}
const LIVE = "[role=status], [role=alert], [role=log], [aria-live]";
const HIDDEN = "[aria-hidden=true], script, style";
/** What one can press, by the look of it: a link in a sentence is part of the sentence. */
const WAYS = "button, summary, a.b";
/** What a screen reader finds there, a longer text only as far as it takes to know that it is long. What stands apart is a sentence apart. */
function words(el: Element, without = HIDDEN) {
  const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let out = "", was: Element | null = null;
  while (out.length < LONG && texts.nextNode()) {
    const text = texts.currentNode.nodeValue!.trim(), at = texts.currentNode.parentElement!;
    if (!text || at.closest(without) || !at.checkVisibility({ visibilityProperty: true })) continue;
    let box = at;
    while (box !== el && /^(inline|contents)$/.test(getComputedStyle(box).display)) box = box.parentElement!;
    out += `${was && box !== was && !/[.,:;!?…]$/.test(out) ? "." : ""} ${text}`;
    was = box;
  }
  return out.replace(/\s+/g, " ").replace(/ (?=[.,:;!?)])/g, "").trim();
}
const LONG = 600;
/** Whether it holds more than ways on: "Yes" and "No" alone do not say what they are about. */
const tells = (el: Element) => !!words(el, `${HIDDEN}, a, button, .vh`);

/** Svelte action for what comes and goes by itself, such as a note with "Undo" in it: the keyboard goes back to where it was before. */
export function lends(el: HTMLElement) {
  let from: Element | null = null;
  const came = (e: FocusEvent) => el.contains(e.relatedTarget as Node | null) || (from = e.relatedTarget as Element | null);
  el.addEventListener("focusin", came);
  return { destroy: () => void (el.contains(document.activeElement) || gone(el) ? giveBack(el, from) : undefined) };
}

/* ---- What had the keyboard is gone ---- */

// Holds for the whole page once this file is loaded. A browser throws the
// keyboard back to the top when the button that has it goes; a screen reader
// starts over with the page. Here it stays in the nearest box that is left
// and has something in it.
let path: Element[] = [];
const nobody = () => !document.activeElement || document.activeElement === document.body;
const gone = (box?: Element) => !!path[0] && !path[0].isConnected && (!box || path.includes(box)) && nobody();
addEventListener("focusin", (e) => (path = e.composedPath().filter((x) => x instanceof Element)), true);
// Pressing where nothing can be pressed puts it down on purpose.
addEventListener("pointerdown", (e) => e.composedPath().some((x) => x instanceof Element && x.matches(CAN)) || (path = []), true);
let look: ReturnType<typeof setTimeout> | undefined;
/** What took the place of the button just pressed. */
let next: HTMLElement | undefined;
/** Switched off while it had the keyboard, such as a button that saves. */
let busy: HTMLElement | undefined;
new MutationObserver((all) => {
  for (const m of all) {
    // A live region that got words speaks for itself.
    const region = m.addedNodes.length && m.target instanceof Element && m.target.closest(LIVE);
    if (region && region !== said) ((lately = Date.now()), (fresh = { text: "" }));
    for (const x of m.addedNodes) x instanceof HTMLElement && news(x);
    // Moved to another place of a list: a browser takes that for gone.
    if (path[0]?.isConnected && nobody() && [...m.addedNodes].some((x) => x.contains(path[0]!))) (path[0] as HTMLElement).focus({ preventScroll: true });
    if (m.type !== "attributes" || !(m.target instanceof HTMLElement)) continue;
    const off = m.target.matches(":disabled");
    if (off && m.target === path[0]) ((busy = m.target), setTimeout(goOn, 50));
    // It can be pressed again: whoever pressed it goes on from there.
    else if (!off && m.target === busy) (nobody() && path[0] === busy && busy.focus({ preventScroll: true }), (busy = undefined));
  }
  if (gone()) soon();
}).observe(document, { childList: true, subtree: true, attributeFilter: ["disabled"] });
/** The fields with something in them, near a button that is pressed without a mouse. */
let wrote: (HTMLInputElement | HTMLTextAreaElement)[] = [];
const TEXT = 'textarea, input:not([type]), input:is([type="text"], [type="search"], [type="email"], [type="url"], [type="tel"], [type="password"], [type="number"])';
addEventListener(
  "click",
  (e) => {
    const button = e.detail === 0 && e.target instanceof Element ? e.target.closest("button") : null;
    let box: HTMLElement | null = button && (button.form ?? button.parentElement);
    for (wrote = []; box && !wrote.length; box = box.parentElement) wrote = [...box.querySelectorAll<HTMLInputElement>(TEXT)].filter((x) => x.value);
  },
  true,
);
/**
 * What was written is sent and its field empty again, and the button that sent
 * it is off until there is more to say: whoever pressed it goes on in the field.
 */
function goOn() {
  if (!busy?.isConnected || !busy.matches(":disabled") || !nobody() || !wrote.length) return;
  const field = wrote.find((x) => !x.value && x.isConnected && !x.disabled && seen(x));
  if (field) field.focus({ preventScroll: true });
  else setTimeout(goOn, 200);
}
/**
 * First whoever took it away may put the keyboard somewhere better. The
 * moment is for screen readers, too: one that hears of the new place together
 * with the end of the old one says neither.
 */
function soon() {
  look ??= setTimeout(() => {
    const to = next;
    look = next = undefined;
    if (!gone()) return;
    if (to?.isConnected) return take(to);
    // An emptied corner of a row is no place to be: the row is. What is read out says what it is about.
    const here = path.filter((x) => x.isConnected && seen(x) && words(x));
    const near = here[0] && !here[0].matches("main, body, html") && !here[0].querySelector("main") ? here[0] : top();
    if (near instanceof HTMLElement) take(near, here.find(tells));
  }, 50);
}

/* ---- The headline is the answer ---- */

// "Next week" changes what stands at the top of the page and nothing near the
// button: whoever pressed it without a mouse hears that, unless the page says
// something itself or the keyboard goes on to another place.
/** The headline of the page, and the small line above it that says whose or when. */
const heads = () => {
  const head = [...document.querySelectorAll("main h1")].find((x) => !x.closest(LIVE) && seen(x)), over = head?.previousElementSibling;
  return [over?.matches("p, small") ? words(over) : "", head ? words(head) : ""];
};
let watch: ReturnType<typeof setInterval> | undefined;
addEventListener(
  "click",
  (e) => {
    clearInterval(watch);
    const on = document.activeElement;
    if (e.detail || !(e.target instanceof Element) || !on?.contains(e.target) || !on.closest("main")) return;
    const was = heads(), page = location.pathname, since = Date.now();
    if (!was[1]) return;
    let now = was;
    watch = setInterval(() => {
      if (Date.now() - since > 4000 || lately > since || location.pathname !== page || document.activeElement !== on) return clearInterval(watch);
      const before = now;
      now = heads();
      // While it loads there is none, or half of it.
      if (!now[1] || now.join() !== before.join() || now.join() === was.join()) return;
      clearInterval(watch);
      say(brief(now.filter((x, i) => x && x !== was[i]).map((x) => (/[.!?…]$/.test(x) ? x : `${x}.`)).join(" ")));
    }, 150);
  },
  true,
);

/**
 * Svelte action for a role="menu" with its role="menuitem"s, on the list while
 * it is open: the first way has the keyboard, the arrows, Home, End and a
 * letter lead to the others, Escape and Tab close it.
 */
export function menu(box: HTMLElement, close: () => void) {
  const from = document.activeElement, all = () => [...box.querySelectorAll<HTMLElement>('[role^="menuitem"]:not(:disabled)')];
  if (from) opener.set(box, from);
  // Where it opens is up to the place around it, which may still be measuring.
  all()[0]?.focus({ preventScroll: true });
  const keys = (e: KeyboardEvent) => {
    const items = all(), i = items.indexOf(document.activeElement as HTMLElement), n = items.length;
    const letter = e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey ? e.key.toLowerCase() : "";
    const to =
      e.key === "ArrowDown" ? items[(i + 1) % n]
      : e.key === "ArrowUp" ? items.at(i <= 0 ? -1 : i - 1)
      : e.key === "Home" ? items[0]
      : e.key === "End" ? items.at(-1)
      : letter ? [...items.slice(i + 1), ...items.slice(0, i + 1)].find((x) => x.textContent?.trim().toLowerCase().startsWith(letter))
      : undefined;
    if (to) (e.preventDefault(), e.stopPropagation(), to.focus());
    else if (e.key === "Escape") (e.preventDefault(), e.stopPropagation(), close());
    // Tab goes on from the button, not from the end of the page.
    else if (e.key === "Tab") (giveBack(box, from), close());
  };
  box.addEventListener("keydown", keys);
  return {
    update: (next: () => void) => void (close = next),
    destroy: () => giveBack(box, from),
  };
}

/* ---- One of several: a role="radiogroup" of role="radio", a role="tablist" of role="tab" ---- */

// Holds for the whole page once this file is loaded. The group is one stop
// for Tab, at what is picked; the arrows pick. Buttons need nothing for it.
const GROUP = '[role="radiogroup"], [role="tablist"]', ONE = '[role="radio"], [role="tab"]';
const group = (x: EventTarget | null) => (x instanceof Element && x.matches(ONE) ? x.closest<HTMLElement>(GROUP) : null);
const members = (g: HTMLElement) => [...g.querySelectorAll<HTMLElement>(ONE)].filter((x) => x.closest(GROUP) === g && !x.matches(':disabled, [aria-disabled="true"]'));
let tabbed = false;
/** Puts back what the last Tab took out of the way. */
let putBack = () => {};
addEventListener(
  "keydown",
  (e) => {
    tabbed = e.key === "Tab" && !e.ctrlKey && !e.altKey && !e.metaKey;
    // The next key can be faster than the timer below.
    putBack();
    if (tabbed) setTimeout(() => (tabbed = false));
    const g = group(e.target);
    if (!g || e.ctrlKey || e.altKey || e.metaKey) return;
    const all = members(g), i = all.indexOf(e.target as HTMLElement);
    if (tabbed) {
      // On from the group, not to its next member.
      const was = all.map((x) => x.getAttribute("tabindex"));
      all.forEach((x, k) => k !== i && (x.tabIndex = -1));
      putBack = () => {
        all.forEach((x, k) => (was[k] === null ? x.removeAttribute("tabindex") : x.setAttribute("tabindex", was[k]!)));
        putBack = () => {};
      };
      setTimeout(() => putBack());
      return;
    }
    // Tabs lie in a row: up and down scroll the page.
    const flat = g.matches('[role="tablist"]:not([aria-orientation="vertical"])');
    const step = e.key === "ArrowRight" || (!flat && e.key === "ArrowDown") ? 1 : e.key === "ArrowLeft" || (!flat && e.key === "ArrowUp") ? -1 : 0;
    const to = step ? all[(i + step + all.length) % all.length] : e.key === "Home" ? all[0] : e.key === "End" ? all.at(-1) : undefined;
    if (!to) return;
    e.preventDefault();
    to.focus();
    if (to !== e.target) to.click();
  },
  true,
);
addEventListener("focusin", (e) => {
  const g = tabbed && group(e.target);
  if (!g || g.contains(e.relatedTarget as Node | null)) return;
  members(g).find((x) => x.getAttribute("aria-checked") === "true" || x.getAttribute("aria-selected") === "true")?.focus();
});

/* ---- Said, not shown ---- */

const said = document.createElement("div");
said.className = "vh";
said.setAttribute("role", "status");
// Out of the page's flow, so it never makes the page a pixel taller.
Object.assign(said.style, { position: "fixed", top: "0" });
const stand = () => document.body.append(said);
if (document.body) stand();
else addEventListener("DOMContentLoaded", stand, { once: true });
let again: ReturnType<typeof setTimeout> | undefined, lately = 0;
/** What is being said, and the line of news it stands in. */
let fresh: { text: string; el?: Element } = { text: "" };
/** Says something to a screen reader that others see: a page that turned, an answer that came. What the page says in a live region of its own needs no second voice. */
export function say(text: string) {
  lately = Date.now();
  fresh = { text: text.trim() };
  tell(text);
}
// A line of news (role="status") that comes with its words already in it is
// read by some screen readers only: they follow what stood there before. Here
// each is said once, by the line above that always stands there.
// Something wrong (role="alert") is said by all of them, but some mix up its
// paragraphs and read its buttons along: it goes the same way, and always.
const NEWS = "[role=status], [aria-live=polite]", WRONG = "[role=alert]";
function news(added: HTMLElement) {
  const all = [added, ...added.querySelectorAll<HTMLElement>(`${NEWS}, ${WRONG}`)].filter((x) => x.matches(`${NEWS}, ${WRONG}`) && x !== said && x.ariaBusy !== "true" && !x.parentElement?.closest(LIVE));
  if (!all.length) return;
  // A whole page that comes brings its own lines along: they are no news.
  const page = !added.matches(`${NEWS}, ${WRONG}`) && (added.textContent?.length ?? 0) > 240;
  const el = all.find((x) => x.matches(WRONG)) ?? (page ? undefined : all[0]);
  if (page) all.forEach(hush);
  if (!el || (!el.matches(WRONG) && Date.now() - lately < 1000)) return;
  const text = el.getAttribute("aria-label") || words(el, `${HIDDEN}, ${WAYS}`);
  if (!text || text.length >= LONG) return;
  hush(el);
  // The same line again a moment later is another box that took the first one's place.
  if (text === fresh.text && Date.now() - lately < 3000) return;
  say(text);
  fresh = { el, text };
}
/** It holds its tongue while it comes in, and speaks when it changes later. */
function hush(el: HTMLElement) {
  if (el.dataset.hush) return;
  const live = el.getAttribute("aria-live");
  el.dataset.hush = "yes";
  el.setAttribute("aria-live", "off");
  setTimeout(() => (delete el.dataset.hush, live ? el.setAttribute("aria-live", live) : el.removeAttribute("aria-live")), 500);
}
function tell(text: string) {
  said.textContent = "";
  clearTimeout(again);
  // The same words twice are news only once they were gone.
  again = setTimeout(() => (said.textContent = text), 60);
}
/** After a page turned without the browser loading one: a screen reader says which, and the keyboard goes on from its heading if what had it is gone or out of reach. */
export function turned(title = document.title) {
  // What became inert loses the keyboard only once the page is drawn.
  requestAnimationFrame(() =>
    setTimeout(() => {
      const at = document.activeElement;
      if (!at || at === document.body || at.closest("[inert]")) top()?.focus({ preventScroll: true });
      // While it still loads the keyboard is on the page, and goes on to the heading once there is one.
      const page = document.activeElement, until = Date.now() + 5000;
      if (!page?.matches("main")) return;
      const wait = setInterval(() => {
        const head = document.activeElement === page && Date.now() < until ? top() : null;
        if (head !== page) (clearInterval(wait), head?.focus({ preventScroll: true }));
      }, 200);
    }),
  );
  say(title);
}
