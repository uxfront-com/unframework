<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import NameProvider from "./NameProvider.svelte";
  import type { Snippet } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["section"],
    "name" | "children" | "class" | "style" | "ref"
  > & {
    name: string;
    children?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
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

<section data-part="forwarding" class={className} {style} bind:this={ref} {...attributes}>
  <NameProvider {name} {children} />
</section>
