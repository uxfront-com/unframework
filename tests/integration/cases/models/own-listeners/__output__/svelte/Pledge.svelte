<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<HTMLInputAttributes, "onheard" | "children" | "class" | "style" | "ref"> & {
    onheard?: (line: string) => void;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let {
    onheard,
    class: className,
    style,
    ref = $bindable(null),
    onchange,
    ...attributes
  }: Props = $props();

  let pledged = $state(false);
</script>

<input
  type="checkbox"
  aria-label="Pledge"
  bind:checked={pledged}
  onchange={(event) => {
    onheard?.(`own ${pledged}`);
    onchange?.(event);
  }}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
/>
