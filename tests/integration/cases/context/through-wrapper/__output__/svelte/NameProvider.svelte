<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts" module>
  export const NameKey = Symbol("uf.through-wrapper.name") as symbol & {
    readonly __value: { readonly value: string };
  };
</script>

<script lang="ts">
  import { type Snippet, setContext } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["div"],
    "name" | "children" | "title" | "class" | "style" | "ref"
  > & {
    name: string;
    children?: Snippet;
    title?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["div"] | null;
  };

  let {
    name,
    children,
    title,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();

  const value = $derived(name);

  setContext(
    NameKey,
    refObject(() => value),
  );

  function refObject<T>(get: () => T): { readonly value: T } {
    return {
      get value() {
        return get();
      },
    };
  }
</script>

<div
  data-part="provider"
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
>{@render title?.()}{@render children?.()}</div>
