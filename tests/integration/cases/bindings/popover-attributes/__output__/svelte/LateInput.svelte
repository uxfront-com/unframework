<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { later } from "./later";
  import { untrack } from "svelte";
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<HTMLInputAttributes, "hint" | "children" | "class" | "style" | "ref"> & {
    hint: string;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let { hint, class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  const text = await untrack(() => later(hint));
</script>

<input
  type="button"
  {...{ value: text }}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
/>
