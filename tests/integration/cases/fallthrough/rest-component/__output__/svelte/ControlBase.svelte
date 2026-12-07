<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<HTMLInputAttributes, "checked" | "children" | "class" | "style" | "ref"> & {
    checked?: boolean;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let {
    checked = $bindable(false),
    class: className,
    style,
    ref = $bindable(null),
    onkeydown,
    ...attributes
  }: Props = $props();

  function toggleOnEnter(event: KeyboardEvent) {
    if (event.key === "Enter") checked = !checked;
  }
</script>

<input
  type="checkbox"
  role="switch"
  bind:checked
  onkeydown={(event) => {
    toggleOnEnter(event);
    onkeydown?.(event);
  }}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
/>
