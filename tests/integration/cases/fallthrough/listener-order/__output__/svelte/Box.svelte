<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<
    HTMLInputAttributes,
    "label" | "onpress" | "children" | "class" | "style" | "ref"
  > & {
    label: string;
    onpress?: () => void;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let {
    label,
    onpress,
    class: className,
    style,
    ref = $bindable(null),
    onclick,
    ...attributes
  }: Props = $props();
</script>

<input
  type="checkbox"
  aria-label={label}
  onclick={(event) => {
    onpress?.();
    onclick?.(event);
  }}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
/>
