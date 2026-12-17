<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let plain = $state("");
  let trimmed = $state("");
  let number = $state<string | number>("");
  let notes = $state("");
  let lazy = $state("");
  let size = $state("a");
  let agreed = $state(false);
  let log = $state.raw<string[]>([]);

  function record(line: string) {
    log = [...log, line];
  }

  const trimmedField = { value: untrack(() => trimmed) };
  const numberField = { value: untrack(() => number) };
  const lazyField = { value: untrack(() => lazy) };
</script>

<section aria-label="Order" class={className} {style} bind:this={ref} {...attributes}>
  <div oninput={() => { record(`plain ${plain}`); plain = ""; }}>
    <input type="text" aria-label="Plain" bind:value={plain} />
  </div
  ><div oninput={() => { record(`trimmed ${trimmed}`); trimmed = ""; }}>
    <input
      type="text"
      aria-label="Trimmed"
      {...trimmedField} {@attach modelText(() => trimmed, (value) => (trimmed = value), { trim: true })}
    />
  </div
  ><div oninput={() => { record(`number ${number}`); number = ""; }}>
    <input
      type="text"
      aria-label="Number"
      {...numberField} {@attach modelText(() => number, (value) => (number = value), { number: true })}
    />
  </div
  ><div oninput={() => { record(`notes ${notes}`); notes = ""; }}>
    <textarea aria-label="Notes" bind:value={notes}></textarea>
  </div
  ><div onchange={() => { record(`lazy ${lazy}`); lazy = ""; }}>
    <input
      type="text"
      aria-label="Lazy"
      {...lazyField} {@attach modelText(() => lazy, (value) => (lazy = value), { lazy: true })}
    />
  </div
  ><div onchange={() => { record(`size ${size}`); size = "a"; }}>
    <select aria-label="Size" bind:value={size}>
      <option value="a">a</option
      ><option value="b">b</option>
    </select>
  </div
  ><div onchange={() => { record(`agreed ${agreed}`); agreed = false; }}>
    <input type="checkbox" aria-label="Agreed" bind:checked={agreed} />
  </div
  ><output>[{plain}] [{trimmed}] [{number}] [{notes}] [{lazy}] [{size}] [{agreed ? "yes" : "no"}]</output
  ><ol aria-label="Log">
    {#each log as line, index (index)}
      <li>{line}</li>
    {/each}
  </ol>
</section>
