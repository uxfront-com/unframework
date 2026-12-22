<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  interface LazyFaderProps {
    start: number;
  }

  type Props = Omit<HTMLInputAttributes, "start" | "children" | "class" | "style" | "ref"> &
    LazyFaderProps & {
      class?: ClassValue;
      style?: string;
      ref?: HTMLElementTagNameMap["input"] | null;
    };

  let { start, class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let level = $state(untrack(() => start));

  const levelField = { value: untrack(() => level) };
</script>

<input
  type="range"
  {...levelField} {@attach modelText(() => level, (value) => (level = value), { lazy: true, number: true })}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
/>
