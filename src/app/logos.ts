// Logos of the apps a company runs and of people's own assistants: a file in
// logos/ first, then the project's mark from simple-icons (CC0) in its brand
// color. Found by the name an app is filed under; without one AppIcon shows
// initials. The marks stay their projects' trademarks and only name their
// software here (logos/README.md).
import {
  siActualbudget, siAffine, siAppsmith, siAudiobookshelf, siBaserow, siBigbluebutton, siBitwarden, siCaldotcom, siChatwoot, siClaude, siCollaboraonline,
  siDirectus, siDiscourse, siDrupal, siElement, siEnte, siErpnext, siExcalidraw, siFormbricks, siFreshrss, siGhost, siGitea, siGitlab, siGooglegemini,
  siGrafana, siHomeassistant, siImmich, siInvoiceninja, siJellyfin, siJitsi, siJoomla, siJoplin, siLimesurvey, siListmonk, siMatomo, siMatrix,
  siMattermost, siMautic, siMealie, siMetabase, siMistralai, siMoodle, siN8n, siOdoo, siOnlyoffice, siOpenproject, siOutline, siPaperlessngx,
  siPeertube, siPenpot, siPerplexity, siPlausibleanalytics, siPrestashop, siRedmine, siRocketdotchat, siRoundcube, siSeafile, siShopware, siTrilium,
  siUmami, siVaultwarden, siWikidotjs, siWoocommerce, siWordpress, siZulip,
} from "simple-icons";

/** own: an app of ours, on a black tile, which a dark page may want lighter. */
export type Logo = { url: string } | { own?: true; path: string; hex: string; title?: string };

/** Logos that are files, by name. Each address is written out: a bundler finds the file only so. */
export const files: ReadonlyMap<string, string> = new Map([
  ["bookstack", new URL("./logos/bookstack.svg", import.meta.url).href],
  ["documenso", new URL("./logos/documenso.svg", import.meta.url).href],
  ["etherpad", new URL("./logos/etherpad.svg", import.meta.url).href],
  ["forgejo", new URL("./logos/forgejo.svg", import.meta.url).href],
  ["hedgedoc", new URL("./logos/hedgedoc.svg", import.meta.url).href],
  ["hermes", new URL("./logos/hermes.svg", import.meta.url).href],
  ["kaneo", new URL("./logos/kaneo.svg", import.meta.url).href],
  ["langfuse", new URL("./logos/langfuse.svg", import.meta.url).href],
  ["memos", new URL("./logos/memos.svg", import.meta.url).href],
  ["nextcloud", new URL("./logos/nextcloud.svg", import.meta.url).href],
  ["openai", new URL("./logos/openai.svg", import.meta.url).href],
  ["uptimekuma", new URL("./logos/uptimekuma.svg", import.meta.url).href],
  ["vikunja", new URL("./logos/vikunja.svg", import.meta.url).href],
]);

const ours = (title: string, path: string) => ({ own: true as const, hex: "111111", title, path });

/** Marks drawn in one color on a field of 24 by 24, by name: those of simple-icons and our own. */
export const brands: ReadonlyMap<string, { own?: true; path: string; hex: string; title: string }> = new Map<string, { own?: true; path: string; hex: string; title: string }>(
  [
    siActualbudget, siAffine, siAppsmith, siAudiobookshelf, siBaserow, siBigbluebutton, siBitwarden, siCaldotcom, siChatwoot, siClaude, siCollaboraonline,
    siDirectus, siDiscourse, siDrupal, siElement, siEnte, siErpnext, siExcalidraw, siFormbricks, siFreshrss, siGhost, siGitea, siGitlab, siGooglegemini,
    siGrafana, siHomeassistant, siImmich, siInvoiceninja, siJellyfin, siJitsi, siJoomla, siJoplin, siLimesurvey, siListmonk, siMatomo, siMatrix,
    siMattermost, siMautic, siMealie, siMetabase, siMistralai, siMoodle, siN8n, siOdoo, siOnlyoffice, siOpenproject, siOutline, siPaperlessngx,
    siPeertube, siPenpot, siPerplexity, siPlausibleanalytics, siPrestashop, siRedmine, siRocketdotchat, siRoundcube, siSeafile, siShopware, siTrilium,
    siUmami, siVaultwarden, siWikidotjs, siWoocommerce, siWordpress, siZulip,
  ].map((i) => [i.slug, { path: i.path, hex: i.hex, title: i.title }]),
)
  // Our own apps are apps like any other. The office suite carries our mark (mark.svg, three quarters
  // the size), the others are drawn from the same blocks: the funnel, the columns, the person, the answer.
  .set("office", ours("Eigen Office", "M.75 0h12a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-.75.75h-12A.75.75 0 0 1 0 5.25V.75A.75.75 0 0 1 .75 0zM.75 7.5h12a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-.75.75h-12a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 1 .75-.75zM24 23.25a.75.75 0 0 1-.75.75H6.75a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 1 .75-.75h10.5a.75.75 0 0 0 .75-.75V6.75a.75.75 0 0 1 .75-.75h4.5a.75.75 0 0 1 .75.75z"))
  .set("eigencrm", ours("Eigen CRM", "M0.75 1.5h22.5a0.75 0.75 0 0 1 0.75 0.75v4.5a0.75 0.75 0 0 1-0.75 0.75h-22.5a0.75 0.75 0 0 1-0.75-0.75v-4.5a0.75 0.75 0 0 1 0.75-0.75zM4.5 9h15a0.75 0.75 0 0 1 0.75 0.75v4.5a0.75 0.75 0 0 1-0.75 0.75h-15a0.75 0.75 0 0 1-0.75-0.75v-4.5a0.75 0.75 0 0 1 0.75-0.75zM8.25 16.5h7.5a0.75 0.75 0 0 1 0.75 0.75v4.5a0.75 0.75 0 0 1-0.75 0.75h-7.5a0.75 0.75 0 0 1-0.75-0.75v-4.5a0.75 0.75 0 0 1 0.75-0.75z"))
  .set("eigenerp", ours("Eigen ERP", "M0.75 15h5.5a0.75 0.75 0 0 1 0.75 0.75v7.5a0.75 0.75 0 0 1-0.75 0.75h-5.5a0.75 0.75 0 0 1-0.75-0.75v-7.5a0.75 0.75 0 0 1 0.75-0.75zM9.25 7.5h5.5a0.75 0.75 0 0 1 0.75 0.75v15a0.75 0.75 0 0 1-0.75 0.75h-5.5a0.75 0.75 0 0 1-0.75-0.75v-15a0.75 0.75 0 0 1 0.75-0.75zM17.75 0h5.5a0.75 0.75 0 0 1 0.75 0.75v22.5a0.75 0.75 0 0 1-0.75 0.75h-5.5a0.75 0.75 0 0 1-0.75-0.75v-22.5a0.75 0.75 0 0 1 0.75-0.75z"))
  .set("eigenhr", ours("Eigen HR", "M8.25 0h7.5a0.75 0.75 0 0 1 0.75 0.75v7.5a0.75 0.75 0 0 1-0.75 0.75h-7.5a0.75 0.75 0 0 1-0.75-0.75v-7.5a0.75 0.75 0 0 1 0.75-0.75zM.75 24a.75.75 0 0 1-.75-.75v-6a6.75 6.75 0 0 1 6.75-6.75h10.5a6.75 6.75 0 0 1 6.75 6.75v6a.75.75 0 0 1-.75.75z"))
  .set("eigenservice", ours("Eigen Service", "M.75 1h22.5a.75.75 0 0 1 .75.75v15.5a.75.75 0 0 1-.75.75h-4.5v4.25a.75.75 0 0 1-1.28.53L12.75 18h-12a.75.75 0 0 1-.75-.75V1.75A.75.75 0 0 1 .75 1zM6.25 5.5a1.25 1.25 0 0 0 0 2.5h11.5a1.25 1.25 0 0 0 0-2.5zM6.25 11a1.25 1.25 0 0 0 0 2.5h6a1.25 1.25 0 0 0 0-2.5z"));

/** Names apps go by where the mark is filed otherwise. */
const alias: Record<string, string> = {
  paperless: "paperlessngx", cal: "caldotcom", calcom: "caldotcom", plausible: "plausibleanalytics", rocketchat: "rocketdotchat", wikijs: "wikidotjs",
  mistral: "mistralai", chatgpt: "openai", codex: "openai", gemini: "googlegemini", collabora: "collaboraonline", actual: "actualbudget", synapse: "matrix", eigenoffice: "office",
};
const norm = (k: string) => {
  const n = k.toLowerCase().replace(/[^a-z0-9]/g, "");
  return alias[n] ?? n;
};

/** The first logo filed under one of the names, if there is one. */
export function logo(...names: (string | undefined)[]): Logo | undefined {
  for (const n of names) {
    if (!n) continue;
    const k = norm(n), url = files.get(k);
    if (url) return { url };
    const brand = brands.get(k);
    if (brand) return brand;
  }
  return undefined;
}
