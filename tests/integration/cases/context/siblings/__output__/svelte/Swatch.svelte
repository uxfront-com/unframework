<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts" module>
  import { loadShade } from "./api";

  export const ShadeKey = Symbol("uf.shade") as symbol & { readonly __value: string };
</script>

<script lang="ts">
  import { type Snippet, setContext, untrack } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["section"],
    "name" | "ticks" | "children" | "class" | "style" | "ref"
  > & {
    name: string;
    ticks: number;
    children?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let {
    name,
    ticks,
    children,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();

  setContext(
    ShadeKey,
    untrack(() => name),
  );

  const shade = await untrack(() => loadShade(name, ticks));
</script>

<section
  aria-label={shade}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
>{@render children?.()}</section>
