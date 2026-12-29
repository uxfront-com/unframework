<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts" generics="Row">
  import type { Snippet } from "svelte";
  import type {
    ClassValue,
    DOMAttributes,
    HTMLOlAttributes,
    SvelteHTMLElements,
  } from "svelte/elements";

  type Props = Omit<
    HTMLOlAttributes & SvelteHTMLElements["ul"],
    | "rows"
    | "ordered"
    | "row"
    | "children"
    | "class"
    | "style"
    | "ref"
    | keyof DOMAttributes<HTMLElementTagNameMap["ol" | "ul"]>
  > &
    Omit<DOMAttributes<HTMLElementTagNameMap["ol" | "ul"]>, "children"> & {
      rows: Row[];
      ordered?: boolean;
      row?: Snippet<[{ row: Row }]>;
      class?: ClassValue;
      style?: string;
      ref?: HTMLElementTagNameMap["ol" | "ul"] | null;
    };

  let {
    rows,
    ordered,
    row: rowSnippet,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<svelte:element
  this={ordered ? "ol" : "ul"}
  class={["rows-base", className]}
  {style}
  bind:this={ref}
  {...attributes}
>
  {#each rows as row, index (index)}
    <li>{@render rowSnippet?.({ row })}</li>
  {/each}
</svelte:element>
