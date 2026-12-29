<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["div"],
    "reading" | "unit" | "children" | "class" | "style" | "ref"
  > & {
    reading?: Snippet<
      [
        {
          size: `${number}px`;
          path: `/users/${string}`;
          pair: [string, number];
          level: "low" | "high";
        },
      ]
    >;
    unit?: Snippet<[{ size: `${number}px`; count: number }]>;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["div"] | null;
  };

  let {
    reading,
    unit,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();

  let width = $state(10);
  let user = $state("x");
  const doubled = $derived(width * 2);
</script>

<div class={["gauge", className]} {style} bind:this={ref} {...attributes}>
  <p>{@render reading?.({
          size: `${width}px`,
          path: `/users/${user}`,
          pair: [user, width],
          level: width > 10 ? "high" : "low",
        })}</p
  ><p>{@render unit?.({ size: width > 10 ? `${width}px` : "0px", count: doubled })}</p
  ><button type="button" onclick={() => (width = 20)}>Grow</button>
</div>
