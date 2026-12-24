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

```ts
import "@cell/ui/base.css";
import "@cell/ui/theme";
```

## Use it

Each release carries the package as a file. No registry and no account is needed:

```
npm install https://github.com/eigen-hq/eigen-ui/releases/download/v0.1.0/cell-ui-0.1.0.tgz
```

## Work on it

`npm ci`, then `npm run check` (types, build, tests). To try a change in an interface, run `npm pack`
here and install the file there. To release, raise `version` in `package.json` and merge to `main`:
the workflow publishes that version once.

Below 1.0 anything may change between versions.

## License

[Apache-2.0](LICENSE). The Eigen name and mark are not part of the grant, see [NOTICE](NOTICE).
