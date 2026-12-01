<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Launch from "./Launch.svelte";
  import Primary from "./Primary.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["div"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["div"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let one = $state("ready");
  let two = $state("ready");
  let got = $state(0);

  function reset() {
    one = "reset";
    two = "reset";
  }
</script>

<div role="toolbar" aria-label="Actions" class={className} {style} bind:this={ref} {...attributes}>
  <Primary text="One" tone="loud" bind:value={one} onclick={(count) => (got = count)}
  /><Launch text="Two" tone="loud" bind:value={two} onclick={(count) => (got = count + 1)}
  /><Primary text="Three"
  /><p>Got {got}, one {one}, two {two}</p
  ><button type="button" onclick={reset}>Reset</button>
</div>
