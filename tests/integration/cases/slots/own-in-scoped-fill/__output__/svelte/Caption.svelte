<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["p"],
    "text" | "children" | "hint" | "class" | "style" | "ref"
  > & {
    text: string;
    children?: Snippet<[{ text: string }]>;
    hint?: Snippet<[{ text: string }]>;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["p"] | null;
  };

  let {
    text,
    children,
    hint,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<p class={["caption", className]} {style} bind:this={ref} {...attributes}>
  <span class="caption-text">{@render children?.({ text })}</span> <small>{@render hint?.({ text })}</small>
</p>
