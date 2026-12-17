<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Memo from "./Memo.svelte";
  import type { Snippet } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["section"],
    "label" | "caption" | "children" | "class" | "style" | "ref" | "title"
  > & {
    label: string;
    caption?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let {
    label,
    caption,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<Memo {label} class={className} {style} bind:ref {...attributes}>{@render caption?.()}</Memo>
