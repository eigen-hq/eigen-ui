// The checks see what they are there for: each fault here is put in on
// purpose and has to be found, and a page without one stays quiet.
import { expect, test } from "@playwright/test";
import { calm, Found, look, visit } from "../src/a11y/index.js";

const page = (body: string, head = "") => `<!doctype html><html lang="en"><head><title>Test</title><style>
  body { margin: 0; padding: 20px; background: #fff; color: #111; font: 16px/1.5 sans-serif } button { min-height: 32px } ${head}</style></head><body><main><h1>Orders</h1>${body}</main></body></html>`;

const FAULTS: Record<string, { rules: string[]; html: string; lang?: string; motion?: boolean }> = {
  "a button without a name": { rules: ["button-name"], html: page("<button></button>") },
  "a pale text": { rules: ["color-contrast"], html: page('<p style="color:#aaa">Three wait</p>') },
  "a pale text over a picture": { rules: ["color-contrast"], html: page('<div style="padding:20px;background:linear-gradient(#fff,#eee)"><p style="color:#aaa">Three wait</p></div>') },
  "a field nobody sees": { rules: ["field-unseen"], html: page('<label>Name <input style="border:0;background:#f4f4f4"></label>') },
  "a switch nobody sees": { rules: ["field-unseen"], html: page('<button role="switch" aria-checked="false" aria-label="On" style="border:0;border-radius:99px;width:44px;background:#e4e4e4"></button>') },
  "a name without the words one sees": { rules: ["label-content-name-mismatch"], html: page('<button aria-label="Go on">Send</button>') },
  "a picture without words": { rules: ["picture-words"], html: page("<div><canvas width=100 height=100></canvas></div>") },
  "a thing only a mouse presses": { rules: ["mouse-only"], html: page('<div style="cursor:pointer">Open the order</div>') },
  "a width that cannot shrink": { rules: ["cut-off-narrow"], html: page('<p style="width:600px;overflow:hidden">Everything that was ordered last week is on its way to the people who wait for it</p>') },
  "a width that cannot grow": { rules: ["cut-off-large"], html: page('<p style="width:260px;overflow:hidden;white-space:nowrap;font-size:1rem;letter-spacing:0;word-spacing:0"><b>Ordered last week, on its way</b></p>') },
  "a middle that grows out of reach": { rules: ["cut-off-large"], html: page('<div style="display:flex;flex-direction:column;justify-content:center;height:120px;overflow:auto"><p style="font-size:1rem;margin:0;width:260px">Ordered last week, on its way to the people who wait for it since yesterday</p></div>') },
  "words that grow under others": { rules: ["cut-off-large"], html: page('<div style="position:relative;height:140px"><p style="font-size:1rem;margin:0;width:260px">Ordered last week, on its way to the people who wait for it</p><p style="position:absolute;top:80px;margin:0;width:260px;background:#fff">Three wait for you, and one more</p></div>') },
  "a height that cannot grow": { rules: ["cut-off-spacing"], html: page('<p style="width:260px;height:26px;overflow:hidden">Ordered last week, on its way</p>') },
  "a focus nobody sees": { rules: ["focus-unseen"], html: page("<button>Send</button>", "button { outline: 0 !important }") },
  "a stop off the screen": { rules: ["focus-hidden"], html: page('<button style="position:absolute;left:-500px">Send</button>') },
  "a keyboard trap": { rules: ["trapped"], html: page('<button>One</button><button onkeydown="event.key===\'Tab\'&&event.preventDefault()">Two</button>') },
  "a heading that skips": { rules: ["heading-order"], html: page("<h4>Open</h4><p>Three</p>") },
  "the wrong language": { rules: ["wrong-language"], html: page("<p>Drei warten</p>"), lang: "de" },
  "something that never rests": { rules: ["moves"], html: page('<div class="x"></div>', "@keyframes x { to { translate: 300px 0 } } .x { width: 60px; height: 60px; background: #111; animation: x 2s linear infinite alternate }") },
};

for (const [name, { rules, html, lang }] of Object.entries(FAULTS))
  test(`found: ${name}`, async ({ page: tab }) => {
    const found = new Found("Test");
    await visit(tab, { name: "Test", path: "/test", html });
    await look(tab, found, { lang });
    const seen = [...new Set(found.all().map((f) => f.rule))];
    for (const r of rules) expect(seen).toContain(r);
  });

test("quiet: a page in order", async ({ page: tab }) => {
  const found = new Found("Test");
  const edge = "border:1px solid #767676;background:#fff";
  await visit(tab, { name: "Test", path: "/test", html: page(`<nav aria-label="Main"><a href="#a">Home</a></nav><h2 id="a">Open</h2><p>Three wait for you, and one is on its way since yesterday.</p><label>Name <input style="${edge}"></label> <label>Day <input type="date" style="${edge}"></label> <button>Send</button><p style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">A long name that is shortened on purpose, as the whole of it is on its own page and nobody needs it here in the list</p>`) });
  await calm(tab);
  await look(tab, found, { lang: "en" });
  expect(found.list()).toEqual([]);
});

test("quiet: an edge around the form, a letter that is a picture, a name cut short", async ({ page: tab }) => {
  const found = new Found("Test");
  const edge = "border:1px solid #767676";
  await visit(tab, { name: "Test", path: "/test", html: page(`<form style="${edge};padding:12px"><input aria-label="What do you need?" style="border:0;height:30px"><p>Invoices, expenses and everything else an office needs on an ordinary day, or simply say it in words of your own.</p><p>Nobody does this yet.</p></form>
    <p></p><label style="display:block;padding:8px;background:#f4f4f4">Key <input style="${edge};background:#fff"></label>
    <p></p><button aria-label="Handbook, needs you"><span aria-hidden="true">H</span>Handbook</button> <button aria-label="Letters and receipts">Letters and rec&hellip;</button>`) });
  await look(tab, found, { lang: "en" });
  expect(found.list()).toEqual([]);
});

test("quiet: a button that is scrolled out of its window", async ({ page: tab }) => {
  const found = new Found("Test");
  await visit(tab, { name: "Test", path: "/test", html: page(`<div role="group" aria-label="Orders" style="padding:20px;background:linear-gradient(#111,#222);color:#fff"><div tabindex="0" role="region" aria-label="List" style="height:140px;overflow:auto"><p style="margin:0 0 6.25rem">Three wait</p><button style="border:0;background:linear-gradient(#fff,#eee);color:#111">Send</button><p style="height:200px">One more</p></div></div>`) });
  await look(tab, found, { lang: "en" });
  expect(found.list()).toEqual([]);
});
