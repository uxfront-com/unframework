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
    oninput,
    ...attributes
  }: Props = $props();

  let nickname = $state("");
</script>

<input
  type="text"
  aria-label="Nickname"
  bind:value={nickname}
  oninput={(event) => {
    onheard?.(`own ${nickname}`);
    oninput?.(event);
  }}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
/>
