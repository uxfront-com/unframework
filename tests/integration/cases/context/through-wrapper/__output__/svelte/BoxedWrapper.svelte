<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import NameProvider from "./NameProvider.svelte";
  import type { Snippet } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["div"],
    "name" | "children" | "class" | "style" | "ref" | "title"
  > & {
    name: string;
    children?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["div"] | null;
  };

  let {
    name,
    children,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<NameProvider {name} class={className} {style} bind:ref {...attributes}>
  <div data-part="box">{@render children?.()}</div>
</NameProvider>
