# Eigen UI

The shared look and components of the Eigen interfaces, in Svelte 5. The console of the
[platform](https://github.com/eigen-hq/eigen-platform) and the staff page define the standard; other
interfaces can build on it.

**What belongs here:** only what at least two interfaces use, and nothing that knows an API, a page
or a person's data.

| Import | What it is |
|---|---|
| `@cell/ui/base.css` | Type scale, buttons, links, dots, focus, motion. Load it first. |
| `@cell/ui/theme` | The person's look (dark, light, seven looks), kept in the browser and painted onto the page |
| `@cell/ui/knobs`, `@cell/ui/derive` | The table behind the look, and the function from it to CSS variables |
| `@cell/ui/tokens.css` | The default look as plain CSS variables, for any framework or none. Dark; `data-tone="paper"` on the root makes it light |
| `@cell/ui/Icon.svelte`, `@cell/ui/icons` | Icons (Phosphor), one name per meaning |
| `@cell/ui/Mark.svelte`, `@cell/ui/mark.svg` | The mark |
| `@cell/ui/Mascot.svelte`, `@cell/ui/mascot` | The mark with a face, and its animation without a framework |
| `@cell/ui/AppIcon.svelte`, `@cell/ui/logos` | An app's tile, and the logos of the apps people open |
| `@cell/ui/keyboard` | What a keyboard and a screen reader expect. Loading it makes every `role="radiogroup"` and `role="tablist"` one stop for Tab, walked with the arrow keys. When the button that has the keyboard goes, the keyboard stays in the nearest box that is left with something in it, and what stands there is its name until the keyboard moves on. A line with `role="status"` is said however it came, a `role="alert"` in its order and without its buttons. A press that changes nothing but the page's headline, such as "next week", is answered with the headline. Actions: `dialog` (takes the keyboard, starts at its heading or a field with `data-first`, and gives it back), `menu`, `arrived` (what a press put there; a form at its first field), `lends` (a note that goes by itself). `say` speaks to a screen reader, `turned` after a page changed, and the keyboard goes to its heading, `skip` takes the keyboard there past a menu |
| `@cell/ui/a11y` | For tests only: what every interface is checked for against WCAG 2.2 AA |
| `@cell/ui/newest` | Overlapping loads: only the newest answer counts, reloads run one at a time |
| `@cell/ui/holds` | The place of what is still read: a part keeps the height it had last time until it is ready, so nothing under it moves |
| `@cell/ui/dictation`, `@cell/ui/qr` | Speech to WAV while it grows; QR codes |

```ts
import "@cell/ui/base.css";
import "@cell/ui/theme";
import "@cell/ui/keyboard";
```

## Accessible from the start

- **Words are read in every look.** `--ink`, `--mute`, `--link`, `--ok`, `--bad` and `--warn-ink` hold 4.5:1 on
  `--bg-page`, `--surface` and `--raised`, in all seven looks and both tones; `--warn`, `--accent` and `--edge` hold
  the 3:1 of what is drawn. Yellow as text is `--warn-ink`, the agent's gradient as text `--grad-ink`, words on red
  `--on-bad`.
- **A field shows where it is.** What one fills in or switches has an edge: `box-shadow: inset 0 0 0 1px var(--edge)`.
- **The device's settings count.** Larger letters in the browser, more contrast, no motion and the colors of a
  Windows contrast theme come through without a line in the interface.
- **Letters that are a picture** (initials, a key) are drawn from `data-i`, so nobody has to listen to them.

Each interface checks its pages with one call; it finds what axe finds, and what axe cannot see: contrast measured from
the pixels, fields without an edge, words cut off when narrow, large or spaced out, and where Tab leads.

```ts
import { audit } from "@cell/ui/a11y";

expect(await audit(page, { name: "Orders", path: "/orders" }, { lang: "de" })).toEqual([]);
// What opens over the page, on a phone:
expect(await audit(page, { name: "New order", path: "/orders" }, { phone: true, open: (p) => p.getByRole("button", { name: "New" }).click() })).toEqual([]);
```

A page can hold and its way still end for the keyboard. The browser tests an interface has already go these ways, so
they can go them without a mouse, too: each click becomes Tab, arrows and Enter, and a test fails where that does not
lead there, where the keyboard is lost after a press, or where a press says nothing. Take `test` from a file of your own:

```ts
import { byKeys } from "@cell/ui/a11y";
import { test as base } from "@playwright/test";

export const test = base.extend<{ hands: void }>({
  hands: [async ({ browser }, use) => (process.env.KEYS && (await byKeys(browser)), await use()), { auto: true }],
}); // KEYS=1 npm run e2e
```

It needs `@playwright/test` and `@axe-core/playwright` as development dependencies.

## Use it

Each release carries the package as a file. No registry and no account is needed:

```
npm install https://github.com/eigen-hq/eigen-ui/releases/download/v0.4.22/cell-ui-0.4.22.tgz
```

## Work on it

`npm ci`, then `npm run check` (types, build, tests). `npm run gallery` shows every shared part on one page
(`http://localhost:5223`), and `npm run e2e` checks it in all looks, by keyboard, and that each check still finds the
fault it is there for. To try a change in an interface, run `npm pack`
here and install the file there. To release, raise `version` in `package.json` and merge to `main`:
the workflow publishes that version once.

Below 1.0 anything may change between versions.

## License

[Apache-2.0](LICENSE). The Eigen name and mark are not part of the grant, see [NOTICE](NOTICE).
