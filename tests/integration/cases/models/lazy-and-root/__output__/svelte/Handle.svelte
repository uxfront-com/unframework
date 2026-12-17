<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<HTMLInputAttributes, "handle" | "children" | "class" | "style" | "ref"> & {
    handle?: string;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let {
    handle = $bindable(""),
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();

  const handleField = { value: untrack(() => handle) };
</script>

<input
  type="text"
  aria-label="Handle"
  {...handleField} {@attach modelText(() => handle, (value) => (handle = value), { trim: true })}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
/>
