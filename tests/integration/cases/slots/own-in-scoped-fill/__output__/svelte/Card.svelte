<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Caption from "./Caption.svelte";
  import type { Snippet } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["p"],
    "label" | "children" | "hint" | "class" | "style" | "ref" | "text"
  > & {
    label: string;
    children?: Snippet;
    hint?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["p"] | null;
  };

  let {
    label,
    children: childrenSnippet,
    hint: hintSnippet,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<Caption text={label} class={className} {style} bind:ref {...attributes}>
  {#snippet children({ text })}
    <b>
      {#if childrenSnippet}{@render childrenSnippet()}{:else}{text}{/if}
    </b>
  {/snippet}{#snippet hint({ text })}
    <i>
      {#if hintSnippet}{@render hintSnippet()}{:else}{text.toLowerCase()}{/if}
    </i>
  {/snippet}
</Caption>
