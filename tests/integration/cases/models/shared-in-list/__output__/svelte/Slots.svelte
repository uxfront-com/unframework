<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import MovedSlot from "./MovedSlot.svelte";
  import OneRowSlot from "./OneRowSlot.svelte";
  import TwiceSlot from "./TwiceSlot.svelte";
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let both = $state<number | string>(1);
  let one = $state<number | string>(1);
  let moved = $state<number | string>(1);

  const bothField = { value: untrack(() => both) };
  const oneField = { value: untrack(() => one) };
  const movedField = { value: untrack(() => moved) };
</script>

<section aria-label="Slots" class={className} {style} bind:this={ref} {...attributes}>
  <TwiceSlot label="Twice">
    <input
      type="number"
      aria-label="Both"
      {...bothField} {@attach modelText(() => both, (value) => (both = value), { number: true })}
    />
  </TwiceSlot
  ><OneRowSlot label="Row">
    <input
      type="number"
      aria-label="One"
      {...oneField} {@attach modelText(() => one, (value) => (one = value), { number: true })}
    />
  </OneRowSlot
  ><MovedSlot label="Place">
    <input
      type="number"
      aria-label="Moved"
      {...movedField} {@attach modelText(() => moved, (value) => (moved = value), { number: true })}
    />
  </MovedSlot
  ><output>[{both}] [{one}] [{moved}]</output>
</section>
