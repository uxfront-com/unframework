<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { ShadeKey } from "./Swatch.svelte";
  import { getContext, hasContext } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["p"], "place" | "children" | "class" | "style" | "ref"> & {
    place: string;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["p"] | null;
  };

  let { place, class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  const shade = hasContext(ShadeKey) ? getContext<(typeof ShadeKey)["__value"]>(ShadeKey) : "none";
</script>

<p class={className} {style} bind:this={ref} {...attributes}>{place}: {shade}</p>
