<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<
    HTMLInputAttributes,
    "value" | "onpick" | "children" | "class" | "style" | "ref"
  > & {
    value: string;
    onpick?: (value: string) => void;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let {
    value,
    onpick,
    class: className,
    style,
    ref = $bindable(null),
    onchange,
    ...attributes
  }: Props = $props();
</script>

<input
  type="radio"
  name="size"
  {...{ value: value }}
  aria-label={value}
  onchange={(event) => {
    onpick?.(value);
    onchange?.(event);
  }}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
/>
