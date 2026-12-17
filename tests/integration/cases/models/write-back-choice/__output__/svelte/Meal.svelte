<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import GuestField from "./GuestField.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let guest = $state("");
  let terms = $state(false);
  let dish = $state("soup");
  let seat = $state("aisle");
</script>

<section aria-label="Meal" class={className} {style} bind:this={ref} {...attributes}>
  <GuestField bind:name={guest} oninput={() => { guest = ""; }}
  /><input
    type="checkbox"
    aria-label="Terms"
    bind:checked={terms}
    onchange={() => { terms = false; }}
  /><input type="radio" name="dish" value="soup" aria-label="Soup" bind:group={dish}
  /><input
    type="radio"
    name="dish"
    value="salad"
    aria-label="Salad"
    bind:group={dish}
    onchange={() => { dish = "soup"; }}
  /><select aria-label="Seat" bind:value={seat} onchange={() => { seat = "aisle"; }}>
    <option value="aisle">Aisle</option
    ><option value="window">Window</option>
  </select
  ><output>[{guest}] [{String(terms)}] [{dish}] [{seat}]</output>
</section>
