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

  let moved = $state(false);
</script>

<div class={className} {style} bind:this={ref} {...attributes}>
  {#if !moved}
    <div role="group" aria-label={`${label} top`}>{@render children?.()}</div>
  {/if}<button type="button" onclick={() => (moved = !moved)}>Move {label}</button
  >{#if moved}
    <div role="group" aria-label={`${label} bottom`}>{@render children?.()}</div>
  {/if}
</div>
