<script lang="ts">
  // Everything the interfaces share, on one page: to look at while changing
  // it, and for the accessibility tests beside it.
  import AppIcon from "../src/app/AppIcon.svelte";
  import { brands, files, logo } from "../src/app/logos.js";
  import Icon from "../src/icon/Icon.svelte";
  import { icons, type IconName } from "../src/icon/icons.js";
  import { arrived, dialog, lends, menu, say, turned } from "../src/keyboard/keyboard.js";
  import Mark from "../src/mark/Mark.svelte";
  import { MOODS, type Mood } from "../src/mascot/mascot.js";
  import Mascot from "../src/mascot/Mascot.svelte";
  import { PRESETS } from "../src/theme/knobs.js";
  import { theme } from "../src/theme/theme.svelte.js";

  let tone = $state("Morning"), tab = $state("One"), sheet = $state(false), list = $state(false), done = $state(false), ordered = $state(false), sent = $state(false), posted = $state(false), weighed = $state(false), ended = $state(false), broken = $state(false), moves = $state(false), asks = $state(0);
  let left = $state(["Rye", "Spelt"]), note = $state(false), away = $state(false), saves = $state(false), words = $state(""), tells = $state(false), order = $state(["Apple", "Pear", "Plum"]), week = $state(0), head = $state("");
  const close = () => (list = false);
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && (sheet = false)} />

<main tabindex="-1">
  <h1><Mark size={28} /> Eigen UI{head}</h1>
  <p class="mute">The look, the parts and what a keyboard does, as the interfaces have them.</p>

  <section aria-labelledby="look">
    <h2 id="look">Look</h2>
    <div class="seg" role="radiogroup" aria-label="Light or dark">{#each ["dark", "light", "system"] as const as m (m)}<button role="radio" aria-checked={theme.mode === m} onclick={() => theme.setMode(m)}>{m}</button>{/each}</div>
    <div class="seg" role="radiogroup" aria-label="Look">{#each Object.keys(PRESETS) as p (p)}<button role="radio" aria-checked={theme.preset === p} onclick={() => theme.pick(p)}>{p}</button>{/each}</div>
  </section>

  <section aria-labelledby="words">
    <h2 id="words">Words</h2>
    {#each ["page", "card", "over"] as on (on)}
      <p class={on}>
        Text on the {on}, <span class="mute">gray</span>, <span class="ok">good</span>, <span class="warn">look at it</span>, <span class="bad">broken</span>, <a class="lk" href="#words">a link</a>,
        <span class="agentv">the agent speaks</span> <span class="kbd">Ctrl K</span>
      </p>
    {/each}
    <p class="tint ok">Good, on its own tint</p>
    <p class="tint bad">Broken, on its own tint</p>
    <p class="code mono"><span style:color="var(--color-code-comment)"># comment</span> <span style:color="var(--color-code-keyword)">keyword</span> <span style:color="var(--color-code-attr)">attr</span> <span style:color="var(--color-code-string)">string</span> <span style:color="var(--color-code-number)">42</span> <span style:color="var(--color-code-title)">title</span> <span style:color="var(--color-code-variable)">variable</span></p>
    <p class="row">{#each ["", "warn", "bad", "agent"] as d (d)}<span class="dot {d}"></span>{d || "good"}{/each}</p>
  </section>

  <section aria-labelledby="press">
    <h2 id="press">To press and fill in</h2>
    <p class="row">
      <button class="b p">Main</button><button class="b">Second</button><button class="b sm">Small</button><button class="b q">Quiet</button><button class="b" disabled>Not now</button><button class="b remove">Remove</button>
      <button class="b" aria-haspopup="menu" aria-expanded={list} onclick={() => (list = !list)}>More</button>
      <button class="b" onclick={() => (sheet = true)}>Open</button>
      <button class="b" onclick={() => say("Saved")}>Save</button>
      {#if done}<span use:arrived>Done</span>{:else}<button class="b" onclick={() => (done = true)}>Do it</button>{/if}
    </p>
    <p class="row"><button class="b" onclick={() => (sent = !sent)}>Send it</button>{#if sent}<span role="status">It went to the mill.</span>{/if}</p>
    <div class="row">{#if posted}<span role="status">It is in the post.</span>{:else}<button class="b" onclick={() => (posted = true)}>Post it</button>{/if}<button class="b">Stamps</button></div>
    <div class="row">{#if weighed}<b>Answer</b><p>It weighs three kilos.</p>{:else}<button class="b" onclick={() => ((weighed = true), say(" It weighs three kilos."))}>Weigh it</button>{/if}<button class="b">Scales</button></div>
    <div class="row"><button class="b" onclick={() => (broken = !broken)}>Call the mill</button>{#if broken}<div role="alert"><strong>The mill does not answer</strong><p>It may be closed.</p><p>Try it <b>after</b> lunch.</p><button class="b">Try again</button></div>{/if}</div>
    <div class="row" role="group" aria-label="Flour"><span>{ordered ? "It is on its way." : "Order more?"}</span><span>{#if ordered}<button class="b" onclick={() => (ordered = false)}>Stop it</button>{:else}<button class="b" onclick={() => (ordered = true)}>Yes</button>{/if}<button class="b">Details</button></span></div>
    <div><h3>What runs for you</h3>{#each ["flour", "salt", "milk", "eggs", "yeast", "sugar", "butter"] as x, i (x)}<div class="row"><button class="b"><b>Every Sunday {x}.</b> <small>{i || !ended ? "At six." : "Ended."}</small></button>{#if !i}{#if ended}<button class="b">Undo</button>{:else}<button class="b" onclick={() => (ended = true)}>End it</button>{/if}{/if}</div>{/each}</div>
    <ul class="row" aria-label="Breads">{#each left as x (x)}<li><button class="b" onclick={() => (left = left.filter((y) => y !== x))}>Throw away {x}</button></li>{/each}</ul>
    <p class="row">{#if !moves}<button class="b" onclick={() => (moves = true)}>Change the address</button>{/if}</p>
    <p class="row">{#if !asks}<button class="b" onclick={() => asks++}>Throw it out</button>{:else if asks === 1}<button class="b" use:arrived onclick={() => asks++}>Really?</button>{:else}<button class="b" use:arrived onclick={() => (asks = 0)}>Bring it back</button>{/if}</p>
    {#if moves}<form class="row" use:arrived><label><input type="radio" name="to" />Shop</label><label><input type="radio" name="to" checked />Mill</label></form>{/if}
    <p role="status">{#if left.length < 2}<span>Spelt is gone.</span>{/if}</p>
    <p class="row"><button class="b" onclick={() => (note = true)}>Lock</button>{#if note}<span use:lends>Locked <button class="b" onclick={() => (note = false)}>Undo</button></span>{/if}</p>
    <p><button class="b" disabled={saves} onclick={() => ((saves = true), setTimeout(() => (saves = false), 120))}>Keep it</button></p>
    <form class="row" onsubmit={(e) => (e.preventDefault(), (tells = true), setTimeout(() => ((tells = false), (words = "")), 120))}><label>For the baker <input bind:value={words} /></label><button class="b" disabled={tells || !words}>Tell him</button></form>
    <p>{#each order as x (x)}<button class="b q" onclick={() => (order = [...order.filter((y) => y !== x), x])}>{x} to the end</button>{/each}</p>
    <p class="row"><button class="b" onclick={() => (week++, setTimeout(() => (head = `, week ${week}`), 300))}>Next week</button></p>
    <p inert={away}><button class="b" onclick={() => ((away = true), turned("Another page"))}>Next page</button></p>
    {#if list}
      <div class="menu" role="menu" tabindex="-1" aria-label="More" use:menu={close}>
        {#each ["Rename", "Move", "Remove"] as x (x)}<button role="menuitem" onclick={() => (close(), x === "Move" && (sheet = true))}>{x}</button>{/each}
      </div>
    {/if}
    <label>Name <input placeholder="Such as Bakery" /></label>
    <div class="seg" role="radiogroup" aria-label="When">{#each ["Morning", "Noon", "Evening"] as x (x)}<button role="radio" aria-checked={tone === x} onclick={() => (tone = x)}>{x}</button>{/each}</div>
    <div class="seg" role="tablist" aria-label="Part">{#each ["One", "Two"] as x (x)}<button role="tab" id="tab-{x}" aria-controls="panel" aria-selected={tab === x} onclick={() => (tab = x)}>{x}</button>{/each}</div>
    <div id="panel" role="tabpanel" aria-labelledby="tab-{tab}">Part {tab}</div>
  </section>

  <section aria-labelledby="pictures">
    <h2 id="pictures">Pictures</h2>
    <p class="row">{#each Object.keys(MOODS) as Mood[] as m (m)}<Mascot mood={m} size={48} label={m} />{/each}<Mascot size={48} ring /></p>
    <p class="row">{#each [...files.keys(), ...brands.keys()] as l (l)}<AppIcon title={l} mark={logo(l)} size={40} tip={l} />{/each}<AppIcon title="Price list" size={40} /></p>
    <p class="row">{#each Object.keys(icons) as IconName[] as i (i)}<Icon name={i} />{/each}</p>
  </section>
</main>

{#if sheet}
  <div class="sheet over" role="dialog" aria-label="A sheet" tabindex="-1" use:dialog>
    <h2>A sheet</h2>
    <p>It has the keyboard until it closes.</p>
    <button class="b" onclick={() => (sheet = false)}>Close</button>
    <div class="seg" role="radiogroup" aria-label="How much">{#each ["Little", "Much"] as x, i (x)}<button role="radio" aria-checked={i === 0}>{x}</button>{/each}</div>
  </div>
{/if}

<style>
  main {
    max-width: 960px;
    margin: 0 auto;
    padding: var(--s8) var(--s4);
    background: var(--bg-page);
  }
  section {
    display: grid;
    gap: var(--s4);
    justify-items: start;
  }
  h2,
  section > p {
    margin: 0;
  }
  h2 {
    margin-top: var(--s5);
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--s2);
  }
  .card,
  .code {
    padding: var(--s3);
    background: var(--surface);
  }
  .over {
    padding: var(--s3);
    background: var(--raised);
  }
  .mute {
    color: var(--mute);
  }
  .ok {
    color: var(--ok);
  }
  .warn {
    color: var(--warn-ink);
  }
  .bad {
    color: var(--bad);
  }
  .tint {
    padding: var(--s3);
    background: color-mix(in oklch, currentColor var(--tint), var(--surface));
  }
  .remove {
    background: var(--bad);
    color: var(--on-bad);
  }
  label {
    display: grid;
    gap: 6px;
  }
  input {
    height: var(--h-l);
    padding: 0 14px;
    border: 0;
    border-radius: var(--r-md);
    background: var(--tint-ink);
    box-shadow: inset 0 0 0 1px var(--edge);
  }
  .seg {
    display: flex;
    flex-wrap: wrap;
    border-radius: var(--r-pill);
    background: var(--tint-ink);
  }
  .seg button {
    min-height: var(--h-b);
    padding: 0 14px;
    border: 0;
    border-radius: var(--r-pill);
    background: none;
  }
  .seg :is([aria-checked="true"], [aria-selected="true"]) {
    background: var(--ink);
    color: var(--bg-page);
  }
  .menu,
  .sheet {
    display: grid;
    gap: var(--s2);
    border-radius: var(--r-md);
    box-shadow: var(--shadow-lg);
  }
  .menu {
    padding: var(--s2);
    background: var(--raised);
  }
  .menu button {
    min-height: var(--h-m);
    border: 0;
    background: none;
    text-align: left;
  }
  .sheet {
    position: fixed;
    top: 20vh;
    left: 50%;
    translate: -50% 0;
    padding: var(--s5);
    outline: 0;
  }
</style>
