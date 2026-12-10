<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Memo from "./Memo.svelte";
  import type { Snippet } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["section"],
    "label" | "children" | "class" | "style" | "ref" | "title"
  > & {
    label: string;
    children?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let {
    label,
    children,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<Memo {label} title={children} class={className} {style} bind:ref {...attributes} />
