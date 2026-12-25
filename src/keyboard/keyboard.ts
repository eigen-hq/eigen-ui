// What a keyboard and a screen reader expect of every interface, in one
// place: what opens takes the keyboard and gives it back, a menu and a choice
// are walked with the arrow keys, and what happens without a new page is said.

const PRESS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [contenteditable]';
const CAN = `${PRESS}, [tabindex]`;
const stops = (box: HTMLElement) => [...box.querySelectorAll<HTMLElement>(CAN)].filter((x) => x.tabIndex >= 0 && x.checkVisibility({ visibilityProperty: true }) && !x.closest("[inert]"));
/** Which button opened the menu something was picked in: the menu is gone by then. */
const opener = new WeakMap<Element, Element>();

function giveBack(box: HTMLElement, from: Element | null) {
  // Someone who went on elsewhere meanwhile stays there.
  const at = document.activeElement;
  if (at && at !== document.body && !box.contains(at)) return;
  const to = from?.isConnected && from !== document.body ? from : document.querySelector("main[tabindex]");
  if (to instanceof HTMLElement || to instanceof SVGElement) to.focus({ preventScroll: true });
}

/**
 * Svelte action for what opens over the page: it takes the keyboard, keeps it
 * while it is open and gives it back to what opened it. The element needs
 * tabindex="-1"; a field with data-first has the keyboard first. loose: the
 * page behind stays in use.
 */
export function dialog(box: HTMLElement, loose = false) {
  const at = document.activeElement, menu = at?.closest("[role=menu]"), from = (menu && opener.get(menu)) ?? at;
  (box.querySelector<HTMLElement>("[data-first]") ?? box).focus({ preventScroll: true });
  const tab = (e: KeyboardEvent) => {
    if (e.key !== "Tab" || e.defaultPrevented) return;
    const all = stops(box), last = all.at(-1), on = document.activeElement;
    if (!last) return e.preventDefault();
    const to = e.shiftKey ? (on === all[0] || on === box ? last : undefined) : on === last ? all[0] : undefined;
    if (to) (e.preventDefault(), to.focus());
  };
  if (!loose) {
    box.setAttribute("aria-modal", "true");
    box.addEventListener("keydown", tab);
  }
  return { destroy: () => giveBack(box, from) };
}

/** Svelte action: what took the place of the button just pressed takes the keyboard and is read out. */
export function arrived(el: HTMLElement) {
  if (!gone()) return;
  take(el);
}
/** The keyboard goes there. A box that is no button says what stands in it, such as "Done": some screen readers only name it. */
function take(el: HTMLElement, about: Element = el) {
  const box = el.tabIndex < 0 && !el.matches(PRESS);
  if (box) el.tabIndex = -1;
  el.focus({ preventScroll: true });
  const text = !box ? "" : words(about).length <= 160 ? words(about) : words(el);
  // A whole section is no answer, a live region speaks for itself, and the page may have said it better.
  if (text && text.length <= 160 && !el.closest(LIVE) && !about.querySelector(LIVE) && Date.now() - lately > 1000) tell(text);
}
const LIVE = "[role=status], [role=alert], [role=log], [aria-live]";
/** What a screen reader finds there, a longer text only as far as it takes to know that it is long. */
function words(el: Element, all = true) {
  const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let out = "";
  while (out.length < 400 && texts.nextNode()) {
    const text = texts.currentNode.nodeValue!.trim(), at = texts.currentNode.parentElement!;
    if (text && !at.closest(all ? HIDDEN : `${HIDDEN}, a, button, .vh`) && at.checkVisibility({ visibilityProperty: true })) out += ` ${text}`;
  }
  return out.replace(/\s+/g, " ").replace(/ (?=[.,:;!?)])/g, "").trim();
}
const HIDDEN = "[aria-hidden=true], script, style";
/** Whether it holds more than ways on: "Yes" and "No" alone do not say what they are about. */
const tells = (el: Element) => !!words(el, false);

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
/** Switched off while it had the keyboard, such as a button that saves. */
let busy: HTMLElement | undefined;
new MutationObserver((all) => {
  for (const m of all) {
    // A live region that got words speaks for itself.
    const region = m.addedNodes.length && m.target instanceof Element && m.target.closest(LIVE);
    if (region && region !== said) lately = Date.now();
    for (const x of m.addedNodes) x instanceof HTMLElement && news(x);
    // Moved to another place of a list: a browser takes that for gone.
    if (path[0]?.isConnected && nobody() && [...m.addedNodes].some((x) => x.contains(path[0]!))) (path[0] as HTMLElement).focus({ preventScroll: true });
    if (m.type !== "attributes" || !(m.target instanceof HTMLElement)) continue;
    const off = m.target.matches(":disabled");
    if (off && m.target === path[0]) busy = m.target;
    // It can be pressed again: whoever pressed it goes on from there.
    else if (!off && m.target === busy) (nobody() && path[0] === busy && busy.focus({ preventScroll: true }), (busy = undefined));
  }
  if (look || !gone()) return;
  // First whoever took it away may put the keyboard somewhere better.
  look = setTimeout(() => {
    look = undefined;
    if (!gone()) return;
    // An emptied corner of a row is no place to be: the row is. What is read out says what it is about.
    const here = path.filter((x) => x.isConnected && x.checkVisibility({ visibilityProperty: true }) && !x.closest("[inert]") && words(x));
    const near = here[0];
    const to = near && near !== document.body && near !== document.documentElement ? near : document.querySelector("main[tabindex]");
    if (to instanceof HTMLElement) take(to, here.find(tells));
  }, 50);
}).observe(document, { childList: true, subtree: true, attributeFilter: ["disabled"] });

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
/** Says something to a screen reader that others see: a page that turned, an answer that came. What the page says in a live region of its own needs no second voice. */
export function say(text: string) {
  lately = Date.now();
  tell(text);
}
// A line of news (role="status") that comes with its words already in it is
// read by some screen readers only: they follow what stood there before. Here
// each is said once, by the line above that always stands there.
const NEWS = "[role=status], [aria-live=polite]";
function news(added: HTMLElement) {
  // A whole page that comes brings its own lines along: they are no news.
  const el = added.matches(NEWS) ? added : (added.textContent?.length ?? 0) <= 240 ? added.querySelector<HTMLElement>(NEWS) : null;
  if (!el || el === said || el.ariaBusy === "true" || el.parentElement?.closest(LIVE) || Date.now() - lately < 1000) return;
  const text = el.getAttribute("aria-label") || words(el);
  if (!text || text.length > 300) return;
  const live = el.getAttribute("aria-live");
  el.setAttribute("aria-live", "off");
  setTimeout(() => (live ? el.setAttribute("aria-live", live) : el.removeAttribute("aria-live")), 500);
  say(text);
}
function tell(text: string) {
  said.textContent = "";
  clearTimeout(again);
  // The same words twice are news only once they were gone.
  again = setTimeout(() => (said.textContent = text), 60);
}
/** After a page turned without the browser loading one: a screen reader says which, and the keyboard goes on from there if what had it is gone or out of reach. */
export function turned(title = document.title) {
  // What became inert loses the keyboard only once the page is drawn.
  requestAnimationFrame(() =>
    setTimeout(() => {
      const at = document.activeElement;
      if (!at || at === document.body || at.closest("[inert]")) document.querySelector<HTMLElement>("main[tabindex]")?.focus({ preventScroll: true });
    }),
  );
  say(title);
}
