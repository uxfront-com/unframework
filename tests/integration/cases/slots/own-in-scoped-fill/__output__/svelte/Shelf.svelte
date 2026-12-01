<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Card from "./Card.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["section"],
    "filled" | "children" | "class" | "style" | "ref"
  > & {
    filled: boolean;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { filled, class: className, style, ref = $bindable(null), ...attributes }: Props = $props();
</script>

<section class={["shelf", className]} {style} bind:this={ref} {...attributes}>
  {#if filled}
    <Card label="Filled">Own text{#snippet hint()}Own hint{/snippet}</Card>
  {:else}
    <Card label="Empty" />
  {/if}
</section>
