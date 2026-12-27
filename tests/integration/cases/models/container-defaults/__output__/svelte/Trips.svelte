<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import TripFilter from "./TripFilter.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let heading = $state("Trips");
  let stops = $state.raw<string[]>(["Porto"]);
  let dates = $state.raw<{ from: number; to: number }>({ from: 3, to: 5 });
</script>

<section aria-label={heading} class={className} {style} bind:this={ref} {...attributes}>
  <TripFilter label={`${heading} out`} /><TripFilter label={`${heading} back`}
  /><TripFilter label="Bound" bind:stops bind:dates
  /><output>Bound to day {dates.to}, {stops.join(", ")}</output
  ><button type="button" onclick={() => (heading = "Journeys")}>Rename</button>
</section>
