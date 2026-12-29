<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Gauge from "./Gauge.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();
</script>

<section class={["panel", className]} aria-label="Panel" {style} bind:this={ref} {...attributes}>
  <Gauge>
    {#snippet reading({ size, path, pair, level })}
      <a href={path} data-level={level}>{size} {pair[0]} {pair[1]}</a>
    {/snippet}{#snippet unit({ size, count })}
      <b>{size} {count}</b>
    {/snippet}
  </Gauge>
</section>
