// The shared parts as a person meets them who does not see them, or does not
// use a mouse: in every look, by keyboard, and as a screen reader hears them.
import { expect, test, type Page } from "@playwright/test";
import { PRESETS } from "../src/theme/knobs.js";
import { audit } from "../src/a11y/index.js";

const on = (page: Page) => page.evaluate(() => document.activeElement?.textContent?.trim() || document.activeElement?.getAttribute("aria-label") || document.activeElement?.tagName);
const press = async (page: Page, ...keys: string[]) => {
  for (const k of keys) await page.keyboard.press(k);
};

for (const contrast of ["no-preference", "more"] as const)
  for (const look of Object.keys(PRESETS))
    test(`every part holds, ${look}${contrast === "more" ? ", with more contrast" : ""}`, async ({ page }) => {
      await page.emulateMedia({ contrast });
      await page.addInitScript((knobs) => localStorage.setItem("cell.look", JSON.stringify({ mode: "system", knobs })), PRESETS[look]!.knobs);
      expect(await audit(page, { name: look, path: "/" }, { lang: "en", tab: look === "Eigen", still: false })).toEqual([]);
    });

test("one of several: one stop for Tab, at what is picked, and the arrows pick", async ({ page }) => {
  await page.goto("/");
  const picked = page.getByRole("radiogroup", { name: "When" }).getByRole("radio", { checked: true });
  await page.getByRole("textbox", { name: "Name" }).focus();
  await press(page, "Tab", "ArrowLeft");
  await expect(picked).toHaveText("Evening");
  await press(page, "Tab");
  expect(await on(page)).toBe("One");
  await press(page, "Shift+Tab");
  expect(await on(page)).toBe("Evening");
  await press(page, "Home", "ArrowDown");
  await expect(picked).toHaveText("Noon");
  await press(page, "Tab", "ArrowDown");
  await expect(page.getByRole("tabpanel")).toHaveText("Part One");
  await press(page, "ArrowRight");
  await expect(page.getByRole("tabpanel")).toHaveText("Part Two");
  // Every member can be reached again: Tab left nothing behind.
  expect(await page.locator('[role="radio"][tabindex], [role="tab"][tabindex]').count()).toBe(0);
});

test("a menu takes the keyboard, is walked, and gives it back", async ({ page }) => {
  await page.goto("/");
  const more = page.getByRole("button", { name: "More" });
  await more.focus();
  await press(page, "Enter");
  expect(await on(page)).toBe("Rename");
  await press(page, "ArrowUp");
  expect(await on(page)).toBe("Remove");
  await press(page, "m");
  expect(await on(page)).toBe("Move");
  await press(page, "Escape");
  await expect(more).toBeFocused();
  await press(page, "Enter", "Tab");
  await expect(page.getByRole("menu")).toBeHidden();
  expect(await on(page)).toBe("Open");
});

test("what opens keeps the keyboard and gives it back, through a menu too", async ({ page }) => {
  await page.goto("/");
  const more = page.getByRole("button", { name: "More" }), sheet = page.getByRole("dialog");
  await more.focus();
  await press(page, "Enter", "ArrowDown", "Enter");
  // It starts at its name, and before that is only its end.
  const name = sheet.getByRole("heading", { name: "A sheet" });
  await expect(name).toBeFocused();
  await press(page, "Shift+Tab");
  expect(await on(page)).toBe("Little");
  await name.focus();
  await press(page, "Tab", "Tab");
  expect(await on(page)).toBe("Little");
  await press(page, "Tab"); // the choice is its last stop
  expect(await on(page)).toBe("Close");
  await press(page, "Shift+Tab");
  expect(await on(page)).toBe("Little");
  await press(page, "Escape");
  await expect(sheet).toBeHidden();
  await expect(more).toBeFocused();
});

test("what a press replaces keeps the keyboard, and what nobody sees is said", async ({ page }) => {
  await page.goto("/");
  const line = page.locator("body > [role=status]");
  await page.getByRole("button", { name: "Do it" }).press("Enter");
  // A box says what is in it, as its name for as long as it has the keyboard; its buttons come up on the way on.
  const place = page.locator(":focus");
  await expect(place).toHaveText("Done");
  await expect(place).toHaveAccessibleName("Done");
  // The corner the button stood in has another button: the keyboard is there, and the row says the answer.
  const corner = page.getByRole("group", { name: "Flour" }).locator("> span").last();
  await page.getByRole("button", { name: "Yes" }).press("Enter");
  await expect(corner).toBeFocused();
  await expect(corner).toHaveAccessibleName("It is on its way.");
  // The same place a second time.
  await page.getByRole("button", { name: "Stop it" }).press("Enter");
  await expect(corner).toHaveAccessibleName("Order more?");
  await page.getByRole("button", { name: "Save" }).press("Enter");
  await expect(line).toHaveText("Saved");
  await expect(corner).not.toHaveAttribute("aria-label");
  // In a long list a line that is a button itself says its own words, not the list's titles.
  await page.getByRole("button", { name: "End it", exact: true }).press("Enter");
  await expect(place).toHaveAccessibleName("Every Sunday flour. Ended. Undo");
  // Gone without anything in its place: the box around it has the keyboard.
  await page.getByRole("button", { name: "Throw away Spelt" }).press("Enter");
  await expect(page.getByRole("list", { name: "Breads" })).toBeFocused();
  // What the page says in a line of its own is not talked over.
  await page.waitForTimeout(200);
  await expect(line).toHaveText("Saved");
  // A note that goes gives it back.
  const lock = page.getByRole("button", { name: "Lock" });
  await lock.press("Enter");
  await press(page, "Tab", "Enter");
  await expect(lock).toBeFocused();
  // Switched off while it saves, and back.
  const keep = page.getByRole("button", { name: "Keep it" });
  await keep.press("Enter");
  await expect(keep).toBeEnabled();
  await expect(keep).toBeFocused();
  // Moved to another place.
  const first = page.getByRole("button", { name: "Apple to the end" });
  await first.press("Enter");
  await expect(page.getByRole("button", { name: /to the end$/ }).last()).toHaveText("Apple to the end");
  await expect(first).toBeFocused();
  // Another page is said, and the keyboard is where it begins.
  const head = page.getByRole("heading", { level: 1 });
  await head.evaluate((h) => h.setAttribute("aria-busy", "true"));
  await page.getByRole("button", { name: "Next page" }).press("Enter");
  await expect(line).toHaveText("Another page");
  await expect(page.getByRole("main")).toBeFocused();
  await head.evaluate((h) => h.removeAttribute("aria-busy")); // it has loaded
  await expect(head).toBeFocused();
  // A form that comes is ready to type in.
  await page.getByRole("button", { name: "Change the address" }).press("Enter");
  await expect(page.getByRole("radio", { name: "Mill" })).toBeFocused();
  // Whoever presses twice at once ends up at what came last.
  await page.getByRole("button", { name: "Throw it out" }).evaluate(async (b: HTMLElement) => {
    b.focus();
    b.click();
    await Promise.resolve();
    [...document.querySelectorAll("button")].find((x) => x.textContent === "Really?")!.click();
  });
  await expect(page.getByRole("button", { name: "Bring it back" })).toBeFocused();
});

test("a line of news is said once, however it came", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Send it" }).press("Enter");
  const line = page.locator(".row [role=status]");
  await expect(page.locator("body > [role=status]")).toHaveText("It went to the mill.");
  // It holds its tongue itself, and speaks again when it changes later.
  await expect(line).not.toHaveAttribute("aria-live");
  // What went wrong too, in its order and without its buttons, whatever was said a moment ago.
  await page.getByRole("button", { name: "Call the mill" }).press("Enter");
  await expect(page.locator("body > [role=status]")).toHaveText("The mill does not answer. It may be closed. Try it after lunch.");
  // A whole page brings its lines along: they are no news, and are read with it.
  const came = await page.evaluate(() => {
    const next = document.createElement("section");
    next.innerHTML = `<h2>Orders</h2>${"<p>Flour for the week, brought on Monday.</p>".repeat(8)}<p role="status">Two are open.</p>`;
    document.querySelector("main")!.append(next);
    return new Promise((r) => setTimeout(() => r([next.querySelector("[role=status]")!.getAttribute("aria-live"), document.querySelector("body > [role=status]")!.textContent!.slice(0, 8)]), 200));
  });
  expect(came).toEqual(["off", "The mill"]);
  // Where the button went and the keyboard is on its box, the news is what the box says: not twice.
  for (const [name, news] of [["Post it", "It is in the post."], ["Weigh it", "It weighs three kilos."]] as const) {
    await page.goto("/");
    await page.getByRole("button", { name }).press("Enter");
    await expect(page.locator(":focus")).toHaveAccessibleName(news);
    await page.waitForTimeout(150);
    await expect(page.locator("body > [role=status]")).toHaveText("");
  }
});

test("what was written is sent, and one goes on in the emptied field", async ({ page }) => {
  await page.goto("/");
  const field = page.getByRole("textbox", { name: "For the baker" }), send = page.getByRole("button", { name: "Tell him" });
  await field.fill("Less salt");
  await send.press("Enter");
  await expect(field).toHaveValue("");
  await expect(field).toBeFocused();
  // On a phone the field would bring its keys along: a tap leaves things as they are.
  await field.fill("More seeds");
  await send.click();
  await expect(field).toHaveValue("");
  await page.waitForTimeout(400);
  await expect(field).not.toBeFocused();
});

test("a page that takes another one's place begins at its heading, with no line of its own for it", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    const turn = document.createElement("button"), next = document.createElement("main");
    turn.textContent = "Start";
    next.innerHTML = "<button>Back</button><h1>Good morning</h1><p>Your time is running.</p>";
    turn.onclick = () => document.querySelector("main")!.replaceWith(next);
    document.querySelector("main")!.prepend(turn);
  });
  await page.getByRole("button", { name: "Start" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Good morning" })).toBeFocused();
});

test("what a press changes at the top of the page only is said", async ({ page }) => {
  await page.goto("/");
  const next = page.getByRole("button", { name: "Next week" }), heard = page.locator("body > [role=status].vh");
  // With a mouse one sees it.
  await next.click();
  await expect(page.locator("h1")).toHaveText(/week 1/);
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(heard).toHaveText("Eigen UI, week 2.");
  await expect(next).toBeFocused();
});

test("nothing takes the keyboard from who has not touched it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Do it" }).click();
  await page.mouse.click(5, 5);
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test("a device with colors of its own still shows what is picked", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/");
  const ground = (name: string) => page.getByRole("radio", { name }).evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(await ground("Morning")).not.toBe(await ground("Noon"));
  expect(await page.getByRole("button", { name: "Second" }).evaluate((e) => getComputedStyle(e).borderTopWidth)).toBe("1px");
});
