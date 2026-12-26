# App logos

Shown next to an app of the same name (`../logos.ts`). A file here wins over
the project's mark from simple-icons (drawings CC0-1.0). They are the
projects' own marks, used to name their software, and stay under their
projects' terms; the Apache license of this repository does not cover them:

| File | Project | Source |
|---|---|---|
| forgejo.svg | Forgejo | codeberg.org/forgejo/governance (CC BY-SA 4.0) |
| nextcloud.svg | Nextcloud | nextcloud.com/brand (trademark of Nextcloud GmbH) |
| bookstack.svg, etherpad.svg, hedgedoc.svg, memos.svg, uptimekuma.svg, vikunja.svg | the project of the name | github.com/homarr-labs/dashboard-icons, `svg/<name>.svg` (the drawings Apache-2.0, the marks their projects'), fetched 2026-12-05 |
| langfuse.svg | Langfuse | github.com/langfuse/langfuse, `web/public/icon.svg` at v4.103.0 (MIT, the mark Langfuse's), fetched 2026-12-22 |
| kaneo.svg | Kaneo | `favicon.svg` in the image ghcr.io/usekaneo/kaneo:2.53.0 (MIT, the mark Kaneo's), taken 2026-12-24 |
| documenso.svg | Documenso | the drawing of its sign in the web app of the image documenso/documenso:v2.23.1 (AGPL-3.0, the mark Documenso's), taken 2026-12-24; in its green |
| hermes.svg | Hermes Agent | github.com/NousResearch/hermes-agent, `assets/icon-master.svg` (MIT, the mark Nous Research's), fetched 2026-12-12; coordinates rounded to a thousandth of its width |
| openai.svg | OpenAI (ChatGPT, Codex) | github.com/homarr-labs/dashboard-icons, `svg/openai.svg` (the drawing Apache-2.0, the mark OpenAI's), fetched 2026-12-08 |

Changed here: inline `style` attributes and `<style>` class rules became
presentation attributes (`fill`, `stroke`), and CSS variables without an
attribute form were dropped, so an interface's CSP (`style-src 'self'`) has
nothing to refuse. The drawing is unchanged.
