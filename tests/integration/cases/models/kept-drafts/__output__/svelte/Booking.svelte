<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Alias from "./Alias.svelte";
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, HTMLFormAttributes } from "svelte/elements";

  type Props = Omit<HTMLFormAttributes, "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["form"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let keys = $state(0);
  let city = $state("");
  let notes = $state("");
  let guest = $state("");
  let nights = $state<number | string>(0);
  let alias = $state("");
  let team = $state("Core");

  const cityField = { value: untrack(() => city) };
  const guestField = { value: untrack(() => guest) };
  const nightsField = { value: untrack(() => nights) };
</script>

<form aria-label="Booking" class={className} {style} bind:this={ref} {...attributes}>
  <label>City <input
    type="text"
    {...cityField} {@attach modelText(() => city, (value) => (city = value), { lazy: true })}
    data-keys={keys}
    onkeyup={() => (keys += 1)}
  /></label
  ><label>Notes <textarea
    value={untrack(() => notes)} {@attach modelText(() => notes, (value) => (notes = value), { lazy: true })}
    data-keys={keys}
    onkeyup={() => (keys += 1)}
  ></textarea></label
  ><label>Guest <input
    type="text"
    {...guestField} {@attach modelText(() => guest, (value) => (guest = value), { trim: true })}
    data-keys={keys}
    onkeyup={() => (keys += 1)}
  /></label
  ><label>Nights <input
    type="text"
    {...nightsField} {@attach modelText(() => nights, (value) => (nights = value), { number: true })}
    data-keys={keys}
    onkeyup={() => (keys += 1)}
  /></label
  ><Alias aria-label="Alias" bind:value={alias} data-keys={keys} onkeyup={() => (keys += 1)}
  /><Alias aria-label="Team" bind:value={team} data-keys={keys}
  /><button
    type="button"
    onclick={() => {
      city = "Porto";
      alias = "Ada";
    }}
  >Suggest</button
  ><output>[{city}] [{notes}] [{guest}] [{nights}] [{alias}] {keys}</output>
</form>
