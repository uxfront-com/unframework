<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["div"],
    "onedited" | "children" | "class" | "style" | "ref"
  > & {
    onedited?: () => void;
    children?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["div"] | null;
  };

  let {
    onedited,
    children,
    class: className,
    style,
    ref = $bindable(null),
    oninput,
    ...attributes
  }: Props = $props();
</script>

<div
  oninput={(event) => {
    onedited?.();
    oninput?.(event);
  }}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
>{@render children?.()}</div>
