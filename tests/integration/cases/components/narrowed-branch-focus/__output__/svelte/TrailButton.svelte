<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { ClassValue, HTMLButtonAttributes } from "svelte/elements";

  type Props = Omit<
    HTMLButtonAttributes,
    "page" | "active" | "children" | "class" | "style" | "ref"
  > & {
    page: number;
    active: "true" | "false";
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["button"] | null;
  };

  let {
    page,
    active,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<button
  type="button"
  class={["trail-button", className]}
  data-active={active}
  {style}
  bind:this={ref}
  {...attributes}
>{`Page ${page}`}</button>
