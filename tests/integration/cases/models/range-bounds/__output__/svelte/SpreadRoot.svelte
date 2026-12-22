<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<HTMLInputAttributes, "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let bounds = $state.raw<{ max: number }>({ max: 200 });
  let level = $state(150);

  const levelField = { value: untrack(() => level) };
</script>

<input
  type="range"
  aria-label="Spread after, root"
  {...levelField} {@attach modelText(() => level, (value) => (level = value), { number: true })}
  max={bounds.max}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
/>
