<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts" generics="Row">
  import RowsBase from "./RowsBase.svelte";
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

<RowsBase {rows} {ordered} class={["rows", className]} {style} bind:ref {...attributes}>
  {#snippet row({ row })}{@render rowSnippet?.({ row })}{/snippet}
</RowsBase>
