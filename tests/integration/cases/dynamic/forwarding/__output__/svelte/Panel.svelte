<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["div"], "title" | "children" | "class" | "style" | "ref"> & {
    title?: Snippet;
    children?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["div"] | null;
  };

  let {
    title,
    children,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<div class={["panel", className]} {style} bind:this={ref} {...attributes}>
  <h4>
    {#if title}{@render title()}{:else}Untitled{/if}
  </h4
  >{#if children}
    <div class="body">{@render children?.()}</div>
  {/if}
</div>
