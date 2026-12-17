<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<HTMLInputAttributes, "name" | "children" | "class" | "style" | "ref"> & {
    name?: string;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let {
    name = $bindable(""),
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<input
  type="text"
  aria-label="Guest"
  bind:value={name}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
/>
