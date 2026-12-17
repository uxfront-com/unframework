<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<HTMLInputAttributes, "offset" | "children" | "class" | "style" | "ref"> & {
    offset?: number | string;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let {
    offset = $bindable(0),
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();

  const offsetField = { value: untrack(() => offset) };
</script>

<input
  type="number"
  aria-label="Offset"
  {...offsetField} {@attach modelText(() => offset, (value) => (offset = value), { number: true })}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
/>
