// Tests told without a mouse and without looking. The browser tests of an
// interface already go the ways that matter; after byKeys each click in them
// is a way there with Tab and the arrows, and a press. A test then fails where
// that way does not lead, where the keyboard falls back to the top of the page
// after a press, and where a press says nothing to someone who only listens.
import { expect, type Browser, type Frame, type Locator, type Page } from "@playwright/test";

/** Stops from one end of a page to the other; more is no way. */
const FAR = 250;

type Ears = { goal?: HTMLElement; was?: Element; said: number; mark: (el: Element) => void; next: () => string; reads: () => string; here?: true };

/** What the page keeps for it: what is to be pressed, and how much was said. */
function listen() {
  if ((window as { ears?: Ears }).ears) return;
  // What has just come in holds its tongue for a moment (data-hush in keyboard.ts); a test is faster than that.
  const LIVE = "[role=status], [role=alert], [role=log], [aria-live=polite], [aria-live=assertive], [data-hush]";
  const STOP = "a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex='-1']), [role=option], [role^=menuitem]";
  // What is in use inside of a part that keeps its insides to itself (a shadow root).
  const inUse = (page = document) => {
    let on = page.activeElement;
    while (on?.shadowRoot?.activeElement) on = on.shadowRoot.activeElement;
    return on as HTMLInputElement | null;
  };
  // A frame keeps its own idea of what is in use after the keyboard has left it.
  const away = () => !!frameElement && inUse(parent.document) !== (frameElement as Element);
  const outside = (el: Node): Node => (el.getRootNode() instanceof ShadowRoot ? outside((el.getRootNode() as ShadowRoot).host) : el);
  const after = (a: Node, b: Node): boolean => (a.getRootNode() === b.getRootNode() ? !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) : outside(a) === outside(b) || after(outside(a), outside(b)));
  const ears: Ears = {
    said: 0,
    mark: (el) => (ears.goal = (el.closest<HTMLElement>(STOP) ?? el.closest("label")?.control ?? el) as HTMLElement),
    /** The key that leads on to it from where the keyboard is; "" once it is there, "gone" when the page drew it anew. */
    next() {
      const goal = ears.goal!, on = inUse();
      if (!goal.isConnected) return "gone";
      if (!on || on === document.body || away()) return "Tab";
      const picked = document.getElementById(on.getAttribute("aria-activedescendant") ?? "");
      if (on === goal || picked === goal) return "";
      const later = after(picked ?? on, goal);
      // One of several is one stop for Tab; the arrows lead on.
      const its = goal.closest("[role=radiogroup], [role=tablist], [role=menu], [role=listbox], [role=toolbar], [role=group]");
      const one = (goal as HTMLInputElement).type === "radio" ? on.type === "radio" && on.name === (goal as HTMLInputElement).name : (goal.tabIndex < 0 || !!its?.matches("[role=radiogroup], [role=tablist], [role=listbox], [role=menu]")) && !!its && (its.contains(on) || its.id === (on.getAttribute("aria-controls") ?? " "));
      // An arrow that leads nowhere is no way on.
      if (one && ears.was === (picked ?? on)) return ((ears.was = undefined), "Tab");
      ears.was = one ? (picked ?? on) : undefined;
      if (one) return its?.matches("[role=group], [role=toolbar], [role=tablist]:not([aria-orientation=vertical])") && on.type !== "radio" ? (later ? "ArrowRight" : "ArrowLeft") : later ? "ArrowDown" : "ArrowUp";
      return later || on.contains(goal) ? "Tab" : "Shift+Tab";
    },
    /** What a screen reader has to say about the place where the keyboard is. */
    reads() {
      const on = inUse();
      if (!on || on === document.body || away()) return "";
      const states = ["aria-label", "aria-expanded", "aria-pressed", "aria-checked", "aria-selected", "aria-current", "aria-invalid"].map((a) => on.getAttribute(a) ?? "");
      return [on.tagName, ...states, (on as HTMLInputElement).value ?? "", (on as HTMLInputElement).checked ?? "", on.matches("summary") && (on.parentElement as HTMLDetailsElement).open, on.textContent!.trim().slice(0, 200)].join("|");
    },
  };
  (window as unknown as { ears: Ears }).ears = ears;
  new MutationObserver((all) => {
    for (const { target, addedNodes, type } of all) {
      const at = target instanceof Element ? target : target.parentElement;
      // A line that comes with its words in it is said by every screen reader only when it is an alert.
      const alert = [...addedNodes].some((x) => x instanceof Element && (x.matches("[role=alert]") || !!x.querySelector("[role=alert]")));
      if (alert || ((type === "characterData" || addedNodes.length) && at?.closest(LIVE)?.textContent?.trim())) ears.said++;
    }
  }).observe(document, { subtree: true, childList: true, characterData: true });
}
declare const ears: Ears;

/** What a test says of a press or a field: only how long it waits for it matters here. */
type How = { timeout?: number };

/** With Tab and the arrows to what is to be pressed or filled in; the frame it is in. */
async function go(target: Locator, { timeout }: How = {}): Promise<Frame> {
  const page = target.page();
  // What is switched off is no stop, and what is hidden neither.
  await expect(target).toBeEnabled({ timeout });
  await expect(target).toBeVisible();
  const el = await target.elementHandle(), frame = (await el?.ownerFrame()) ?? page.mainFrame();
  await frame.evaluate(listen);
  await el?.evaluate((x) => ears.mark(x));
  for (let step = 0; step < FAR; step++) {
    const key = await frame.evaluate(() => ears.next());
    if (!key) return frame;
    // Drawn anew, or closed because the keyboard went past it.
    if (key === "gone") await target.evaluate((x) => ears.mark(x), undefined, { timeout: 3000 }).catch(() => (step = FAR));
    else await page.keyboard.press(key);
  }
  throw new Error(`the keyboard does not get to ${target}`);
}

/** Where the keyboard is and what was said, in a frame or in the page around it. */
async function hears(page: Page, frame: Frame) {
  const now = await frame.evaluate(() => ears.here && ([ears.said, ears.reads()] as const)).catch(() => undefined);
  if (!now || now[1] || frame === page.mainFrame()) return now;
  const around = await page.evaluate(() => (document.activeElement === document.body ? "" : (document.activeElement?.outerHTML.slice(0, 200) ?? "")));
  return [now[0], around] as const;
}

/** How long an answer to a press may take, in ms. */
let waits = 8000;

/** How often the browser itself asked for a file or kept one. Listened to all along: switched on and off with every press, one goes missing now and then. */
const asks = new WeakMap<Page, number>();
function listens(page: Page) {
  if (asks.has(page)) return;
  asks.set(page, 0);
  const more = () => void asks.set(page, asks.get(page)! + 1);
  page.on("filechooser", more).on("download", more);
}

/** A press there, and what comes of it for someone who only listens. */
async function press(target: Locator, how?: How) {
  const page = target.page();
  listens(page);
  const frame = await go(target, how);
  const kind = await frame.evaluate(() => {
    ears.here = true;
    const on = document.activeElement!;
    // A row of the list below a field, picked with the arrows, wants a press.
    if (ears.goal !== on) return "";
    return on.matches("textarea, select, [contenteditable]") ? "text" : on.matches("[role=radio][aria-checked=true], [role=tab][aria-selected=true], button[aria-current=true]") ? "picked" : on.matches("input") ? (on as HTMLInputElement).type : "";
  });
  // Being there is all a click does in a field, and the arrows have picked one of several already.
  if (kind && !["checkbox", "button", "submit", "reset", "image", "file", "color"].includes(kind)) return;
  const before = await hears(page, frame), pages = page.context().pages().length;
  // The browser itself says that it asks for a file, or keeps one, and who else takes over, such as the phone.
  // So it does where a link leads down the same page: Tab goes on from there, though nothing has the keyboard.
  const asked = asks.get(page), away = await frame.evaluate(() => /^(tel|mailto|sms):|^#./.test(document.activeElement?.getAttribute("href") ?? ""));
  await page.keyboard.press(kind === "checkbox" ? "Space" : "Enter");
  const wrong = async () => {
    const now = await hears(page, frame);
    // Another page is read out by the browser, too.
    if (!now || !before || away || asks.get(page) !== asked || page.context().pages().length > pages) return "";
    return !now[1] ? "the keyboard is lost" : now[0] > before[0] || now[1] !== before[1] ? "" : "nothing is said";
  };
  const until = Date.now() + waits;
  let what = await wrong();
  while (what && Date.now() < until) (await page.waitForTimeout(50), (what = await wrong()));
  if (what) throw new Error(`after a press on ${target} ${what}`);
}

/** Whether the mouse is put away, for a test that has a way of its own without one, such as dragging. */
export const mouse = { away: false };

/**
 * From here on every page of these tests is used without a mouse. In a
 * project's own test, so that KEYS=1 runs all of them this way:
 *
 *   export const test = base.extend<{ hands: void }>({
 *     hands: [async ({ browser }, use) => (process.env.KEYS && (await byKeys(browser)), await use()), { auto: true }],
 *   });
 *
 * It holds for all tests of the process; what it returns gives the mouse back.
 * answers: how long what comes of a press may take, in ms.
 */
export async function byKeys(browser: Browser, answers = 8000): Promise<() => void> {
  waits = answers;
  if (mouse.away) return () => {};
  mouse.away = true;
  const page = await browser.newPage();
  const hands = Object.getPrototypeOf(page.locator("body")) as Locator;
  await page.close();
  const { click, tap, check, uncheck, fill, pressSequentially, selectOption } = hands;
  hands.click = hands.tap = function (how) {
    return press(this, how);
  };
  hands.check = async function (how) {
    if (!(await this.isChecked(how))) await press(this, how);
  };
  hands.uncheck = async function (how) {
    if (await this.isChecked(how)) await press(this, how);
  };
  hands.fill = async function (...what) {
    await go(this, what[1]);
    await fill.apply(this, what);
  };
  hands.pressSequentially = async function (...what) {
    await go(this, what[1]);
    await pressSequentially.apply(this, what);
  };
  hands.selectOption = async function (...what) {
    await go(this, what[1]);
    return selectOption.apply(this, what);
  };
  return () => {
    Object.assign(hands, { click, tap, check, uncheck, fill, pressSequentially, selectOption });
    mouse.away = false;
  };
}
