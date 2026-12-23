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

  let alias = $state("");
  let seats = $state<number | string>("");
  let label = $state("");
  let code = $state("");
  let limit = $state<number | string>(1);
  let owner = $state("");
  let edits = $state(0);

  const aliasField = { value: untrack(() => alias) };
  const seatsField = { value: untrack(() => seats) };
  const labelField = { value: untrack(() => label) };
  const codeField = { value: untrack(() => code) };
  const limitField = { value: untrack(() => limit) };
  const ownerField = { value: untrack(() => owner) };
</script>

<section aria-label="Tag editor" class={className} {style} bind:this={ref} {...attributes}>
  <div>
    <label>Alias<input
      type="text"
      {...aliasField} {@attach modelText(() => alias, (value) => (alias = value), { trim: true })}
      oninput={() => { alias = ""; }}
    /></label>
  </div
  ><div>
    <label>Seats<input
      type="number"
      {...seatsField} {@attach modelText(() => seats, (value) => (seats = value), { number: true })}
      oninput={() => { if (Number(seats) > 10) seats = 10; }}
    /></label>
  </div
  ><div>
    <label>Label<input
      type="text"
      {...labelField} {@attach modelText(() => label, (value) => (label = value), { lazy: true })}
      oninput={() => { edits = edits + 1; }}
      onchange={() => { label = ""; }}
    /></label>
  </div
  ><div>
    <label>Code<input
      type="text"
      {...codeField} {@attach modelText(() => code, (value) => (code = value), { lazy: true })}
      onchange={() => { code = code.toUpperCase(); }}
    /></label>
  </div
  ><div>
    <label>Limit<input
      type="number"
      {...limitField} {@attach modelText(() => limit, (value) => (limit = value), { lazy: true, number: true })}
      onchange={() => { limit = Math.min(Number(limit), 10); }}
    /></label>
  </div
  ><div>
    <label>Owner<input
      type="text"
      {...ownerField} {@attach modelText(() => owner, (value) => (owner = value), { lazy: true })}
      onblur={() => { owner = ""; }}
    /></label>
  </div
  ><output>[{alias}] [{seats}] [{label}] [{code}] [{limit}] [{owner}]</output
  ><p>Edits: {edits}</p>
</section>
