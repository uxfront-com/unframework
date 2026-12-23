<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let many = $state<number | string>(1);
  const rows = ["a", "b"];

  const manyField = { value: untrack(() => many) };
</script>

<section aria-label="Rows" class={className} {style} bind:this={ref} {...attributes}>
  {#each rows as row (row)}
    <input
      type="number"
      aria-label={`Many ${row}`}
      {...manyField} {@attach modelText(() => many, (value) => (many = value), { number: true })}
    />
  {/each}
</section>
