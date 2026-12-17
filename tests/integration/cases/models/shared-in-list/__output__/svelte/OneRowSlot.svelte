<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["div"], "label" | "children" | "class" | "style" | "ref"> & {
    label: string;
    children?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["div"] | null;
  };

  let {
    label,
    children,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();

  const rows = ["only"];
</script>

<div class={className} {style} bind:this={ref} {...attributes}>
  {#each rows as row (row)}
    <div role="group" aria-label={`${label} ${row}`}>{@render children?.()}</div>
  {/each}
</div>
