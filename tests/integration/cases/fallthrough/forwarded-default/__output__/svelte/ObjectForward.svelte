<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Leaf from "./Leaf.svelte";
  import type { Snippet } from "svelte";
  import type { ClassValue, HTMLButtonAttributes } from "svelte/elements";

  type Props = Omit<HTMLButtonAttributes, "children" | "class" | "style" | "ref"> & {
    children?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["button"] | null;
  };

  let { children, class: className, style, ref = $bindable(null), ...attributes }: Props = $props();
</script>

<Leaf
  class={["from-forward", className]}
  {style}
  bind:ref
  {...attributes}
>{@render children?.()}</Leaf>
