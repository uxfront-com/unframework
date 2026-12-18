<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import NameProvider from "./NameProvider.svelte";
  import type { Snippet } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["div"],
    "name" | "title" | "children" | "class" | "style" | "ref"
  > & {
    name: string;
    title?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["div"] | null;
  };

  let {
    name,
    title,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<NameProvider {name} {title} class={className} {style} bind:ref {...attributes} />
