<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<HTMLInputAttributes, "number" | "children" | "class" | "style" | "ref"> & {
    number?: string;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let {
    number = $bindable(""),
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<input
  type="text"
  aria-label="Phone"
  bind:value={number}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
/>
