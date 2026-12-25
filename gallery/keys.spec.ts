// The way to run a test without a mouse: it reaches what a person reaches, and
// fails where a person without a mouse, or one who only listens, is stuck.
import { expect, test, type Page } from "@playwright/test";
import { byKeys } from "../src/a11y/index.js";

let back = () => {};
test.beforeAll(async ({ browser }) => void (back = await byKeys(browser, 1500)));
test.afterAll(() => back());
const put = (page: Page, body: string) => page.setContent(`<html lang="en"><body>${body}<p role="status" id="line"></p><script>const say = (x) => (line.textContent = x);</script></body></html>`);

test("it gets to whatever the keyboard gets to, and presses it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "For the baker" }).fill("Less salt");
  await page.getByRole("radiogroup", { name: "When" }).getByRole("radio", { name: "Evening" }).click();
  await expect(page.getByRole("radio", { name: "Evening" })).toBeChecked();
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("menuitem", { name: "Move", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: "Two" }).click();
  await expect(page.getByRole("tabpanel")).toHaveText("Part Two");

  // A row of buttons with one stop, a field with a list, a box to tick, a file, an alert that comes with its words, a frame, and a part that keeps its insides to itself.
  await put(page, `<div role="group">${[0, 1, 2].map((i) => `<button tabindex="${i ? -1 : 0}" onclick="say('${i}')" onkeydown="({ ArrowRight: this.nextElementSibling, ArrowLeft: this.previousElementSibling })[event.key]?.focus()">Card ${i}</button>`).join("")}</div>
    <input role="combobox" aria-label="Who" aria-controls="who" aria-expanded="true" onkeydown="if (event.key === 'ArrowDown') this.setAttribute('aria-activedescendant', this.getAttribute('aria-activedescendant') === 'w0' ? 'w1' : 'w0'); if (event.key === 'Enter') say(this.getAttribute('aria-activedescendant'))"><div id="who" role="listbox"><div id="w0" role="option">Anna</div><div id="w1" role="option">Ben</div></div>
    <label><input type="checkbox" onchange="say('ticked')">Agreed</label> <input type="file" aria-label="Photo"> <a href="#line">To the end</a> <button onclick="this.insertAdjacentHTML('afterend', '<p role=alert>It is closed.</p>')">Ask</button>
    <iframe srcdoc="<button onclick='this.textContent = &quot;Closed&quot;'>Close</button>"></iframe>
    <div><template shadowrootmode="open"><button onclick="this.textContent = 'Thanks'">Help</button></template></div>`);
  await page.getByRole("button", { name: "Card 2" }).click();
  await expect(page.locator("#line")).toHaveText("2");
  await page.getByRole("button", { name: "Card 1" }).click();
  await page.getByRole("option", { name: "Ben" }).click();
  await expect(page.locator("#line")).toHaveText("w1");
  await page.getByLabel("Agreed").check();
  await page.getByLabel("Agreed").uncheck();
  await page.getByLabel("Photo").click();
  await page.getByRole("link", { name: "To the end" }).click();
  await page.getByRole("button", { name: "Ask" }).click();
  await page.frameLocator("iframe").getByRole("button", { name: "Close" }).click();
  await expect(page.frameLocator("iframe").getByRole("button", { name: "Closed" })).toBeVisible();
  await page.getByRole("button", { name: "Help" }).click();
  await expect(page.getByRole("button", { name: "Thanks" })).toBeVisible();
});

test("it fails where the keyboard does not get to, is lost, or hears nothing", async ({ page }) => {
  await put(page, `<div onclick="say('yes')">Only for a mouse</div><button onclick="this.remove()">Goes</button><button>Mute</button><button>Next</button>`);
  await expect(page.getByText("Only for a mouse").click()).rejects.toThrow("the keyboard does not get to");
  await expect(page.getByRole("button", { name: "Mute" }).click()).rejects.toThrow("nothing is said");
  await expect(page.getByRole("button", { name: "Goes" }).click()).rejects.toThrow("the keyboard is lost");
  // It waits for what is to come as long as the test says.
  await expect(page.getByRole("button", { name: "Never there" }).click({ timeout: 100 })).rejects.toThrow("100ms");
});
