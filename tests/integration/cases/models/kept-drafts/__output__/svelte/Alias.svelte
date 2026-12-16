<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<HTMLInputAttributes, "value" | "children" | "class" | "style" | "ref"> & {
    value?: string;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let {
    value = $bindable(""),
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();

  const valueField = { value: untrack(() => value) };
</script>

<input
  type="text"
  {...valueField} {@attach modelText(() => value, (value) => (value = value), { lazy: true })}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
/>
