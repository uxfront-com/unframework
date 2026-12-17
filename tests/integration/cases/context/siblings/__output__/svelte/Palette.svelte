<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import ShadeLabel from "./ShadeLabel.svelte";
  import Swatch from "./Swatch.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["main"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["main"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();
</script>

<main class={className} {style} bind:this={ref} {...attributes}>
  <Swatch name="red" ticks={3}>
    <ShadeLabel place="First" />
  </Swatch
  ><Swatch name="blue" ticks={1}>
    <ShadeLabel place="Second" />
  </Swatch
  ><ShadeLabel place="Outside" />
</main>
