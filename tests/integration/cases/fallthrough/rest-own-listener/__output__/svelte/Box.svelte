<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<
    HTMLInputAttributes,
    "label" | "ontoggled" | "children" | "class" | "style" | "ref"
  > & {
    label: string;
    ontoggled?: () => void;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let {
    label,
    ontoggled,
    class: className,
    style,
    ref = $bindable(null),
    onchange,
    ...rest
  }: Props = $props();
</script>

<input
  type="checkbox"
  class={["box", className]}
  aria-label={label}
  title="Box's own"
  onchange={(event) => {
    ontoggled?.();
    onchange?.(event);
  }}
  {style}
  {...rest}
  bind:this={ref}
/>
