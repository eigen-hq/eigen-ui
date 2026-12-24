<script lang="ts">
  // An app as people know it from their phone: its logo on its brand color,
  // its initials without one. What is up with the app is the interface's to
  // say: class names the state, children lay a badge over the tile. size is
  // in pixels, or a CSS length where the place around it decides.
  import type { Snippet } from "svelte";
  import Mark from "../mark/Mark.svelte";
  import type { Logo } from "./logos.js";
  let { title, mark, size = 56, tip, class: cls = "", children }: { title: string; mark?: Logo; size?: number | string; /** What the pointer reads, if anything. */ tip?: string; class?: string; children?: Snippet } = $props();
  const initials = $derived(title.trim().split(/\s+/).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase());
  const hex = $derived(mark && "hex" in mark ? mark.hex : undefined);
</script>

<span data-icon class="tile {cls}" class:img={mark && "url" in mark} class:own={mark && "own" in mark} style:--ts={typeof size === "number" ? `${size}px` : size} style:--c={hex ? `color-mix(in oklch, #${hex} calc(var(--appsat, 1) * 100%), var(--app-mono))` : "var(--app-mono)"} title={tip}>
  {#if mark && "own" in mark}<Mark />
  {:else if mark && "path" in mark}<svg viewBox="0 0 24 24" aria-hidden="true"><path d={mark.path} /></svg>
  {:else if mark && "url" in mark}<img src={mark.url} alt="" draggable="false" />
  {:else}<b aria-hidden="true" data-i={initials}></b>{/if}
  {@render children?.()}
</span>

<style>
  .tile {
    position: relative;
    flex: none;
    width: var(--ts);
    height: var(--ts);
    border-radius: calc(var(--ts) * 0.225);
    background: var(--c);
    display: grid;
    place-items: center;
    color: var(--white);
    box-shadow: 0 1px 2px rgb(0 0 0 / 0.14), 0 0 0 0.5px rgb(0 0 0 / 0.08), 0 12px 18px -12px color-mix(in oklch, var(--c) var(--icw, 46%), transparent);
    transition: transform var(--d2) var(--ease), filter var(--d2) var(--ease), box-shadow var(--d2) var(--ease);
  }
  :global(:root[data-live="0"]) .tile {
    box-shadow: 0 1px 2px rgb(0 0 0 / 0.14), 0 0 0 0.5px rgb(0 0 0 / 0.08);
  }
  .img {
    background: var(--white);
  }
  .tile > :global(svg) {
    width: 50%;
    height: 50%;
    fill: var(--white);
  }
  img {
    width: 62%;
    height: 62%;
    object-fit: contain;
  }
  b {
    font-size: calc(var(--ts) * 0.34);
    font-weight: 700;
    letter-spacing: 0;
  }
</style>
