<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["ul"], "items" | "children" | "class" | "style" | "ref"> & {
    items: string[];
    children?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["ul"] | null;
  };

  let {
    items,
    children,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<ul class={["rows", className]} aria-label="Rows" {style} bind:this={ref} {...attributes}>
  {#each items as item (item)}
    <li>{item} {@render children?.()}</li>
  {/each}
</ul>
