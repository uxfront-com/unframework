<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Rows from "./Rows.svelte";
  import type {
    ClassValue,
    DOMAttributes,
    HTMLOlAttributes,
    SvelteHTMLElements,
  } from "svelte/elements";

  type Props = Omit<
    HTMLOlAttributes & SvelteHTMLElements["ul"],
    | "names"
    | "ordered"
    | "children"
    | "class"
    | "style"
    | "ref"
    | "rows"
    | "row"
    | keyof DOMAttributes<HTMLElementTagNameMap["ol" | "ul"]>
  > &
    Omit<DOMAttributes<HTMLElementTagNameMap["ol" | "ul"]>, "children"> & {
      names: string[];
      ordered?: boolean;
      class?: ClassValue;
      style?: string;
      ref?: HTMLElementTagNameMap["ol" | "ul"] | null;
    };

  let {
    names,
    ordered,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<Rows rows={names} {ordered} class={["names", className]} {style} bind:ref {...attributes}>
  {#snippet row({ row })}
    <span>{row}</span>
  {/snippet}
</Rows>
