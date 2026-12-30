<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue, HTMLButtonAttributes } from "svelte/elements";

  type Props = Omit<
    HTMLButtonAttributes,
    "label" | "onpick" | "children" | "class" | "style" | "ref"
  > & {
    label: string;
    onpick?: () => void;
    children?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["button"] | null;
  };

  let {
    label,
    onpick,
    children,
    class: className,
    style,
    ref = $bindable(null),
    onclick,
    ...attributes
  }: Props = $props();
</script>

<button
  type="button"
  class={["page", className]}
  onclick={(event) => {
    onpick?.();
    onclick?.(event);
  }}
  {style}
  bind:this={ref}
  {...attributes}
>{label}{@render children?.()}</button>
