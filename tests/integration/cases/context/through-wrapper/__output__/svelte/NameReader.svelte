<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { NameKey } from "./NameProvider.svelte";
  import { getContext, hasContext } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["span"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["span"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let none = $state("none");
  const name = hasContext(NameKey)
    ? getContext<(typeof NameKey)["__value"]>(NameKey)
    : refObject(() => none);

  function refObject<T>(get: () => T): { readonly value: T } {
    return {
      get value() {
        return get();
      },
    };
  }
</script>

<span
  data-part="consumer"
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
>{name.value}</span>
