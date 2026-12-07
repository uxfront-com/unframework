<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue, HTMLLabelAttributes } from "svelte/elements";

  type Props = Omit<HTMLLabelAttributes, "children" | "class" | "style" | "ref"> & {
    children?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["label"] | null;
  };

  let { children, class: className, style, ref = $bindable(null), ...attributes }: Props = $props();
</script>

<label
  class={["shell", className]}
  {style}
  bind:this={ref}
  {...attributes}
>{@render children?.()}</label>
