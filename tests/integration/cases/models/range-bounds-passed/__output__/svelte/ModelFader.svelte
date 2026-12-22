<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<HTMLInputAttributes, "value" | "children" | "class" | "style" | "ref"> & {
    value?: number;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let {
    value = $bindable(0),
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();

  const valueField = { value: untrack(() => value) };
</script>

<input
  type="range"
  {...valueField} {@attach modelText(() => value, (value) => (value = value), { number: true })}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
/>
