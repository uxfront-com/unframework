<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Offset from "./Offset.svelte";
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let temp = $state<number | string>(1);
  let step = $state<number | string>(1);
  let limit = $state<number | string>(1);
  let offset = $state<number | string>(1);
  let edits = $state(0);

  const tempField = { value: untrack(() => temp) };
  const stepField = { value: untrack(() => step) };
  const limitField = { value: untrack(() => limit) };
</script>

<section aria-label="Thermostat" class={className} {style} bind:this={ref} {...attributes}>
  <label>Temperature<input
    type="number"
    {...tempField} {@attach modelText(() => temp, (value) => (temp = value), { number: true })}
  /></label
  ><label>Step<input
    type="number"
    {...stepField} {@attach modelText(() => step, (value) => (step = value), { number: true })}
    oninput={() => { edits = edits + 1; }}
  /></label
  ><label>Limit<input
    type="number"
    {...limitField} {@attach modelText(() => limit, (value) => (limit = value), { lazy: true, number: true })}
    oninput={() => { edits = edits + 1; }}
  /></label
  ><Offset bind:offset /><output>[{temp}] [{step}] [{limit}] [{offset}] {typeof temp}</output
  ><p>Edits: {edits}</p
  ><button type="button" onclick={() => { temp = 10; }}>Ten</button>
</section>
