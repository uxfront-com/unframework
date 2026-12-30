<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Results from "./Results.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["main"],
    "filled" | "searching" | "children" | "class" | "style" | "ref"
  > & {
    filled: boolean;
    searching: boolean;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["main"] | null;
  };

  let {
    filled,
    searching,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<main class={className} {style} bind:this={ref} {...attributes}>
  {#if filled}
    <Results {searching} emptyLabel="No rows">
      {#snippet empty()}Add a row{/snippet}
    </Results>
  {:else}
    <Results {searching} emptyLabel="No rows" />
  {/if}
</main>
