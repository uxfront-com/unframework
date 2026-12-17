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

  let size = $state<number | string>(1);
  let rows = $state.raw(["a", "b"]);
  const columns = ["1", "2"];

  const sizeField = { value: untrack(() => size) };
</script>

<section aria-label="Grid" class={className} {style} bind:this={ref} {...attributes}>
  {#each rows as row (row)}
    <p>
      {#each columns as column (column)}
        <input
          type="number"
          aria-label={`${row}${column}`}
          {...sizeField} {@attach modelText(() => size, (value) => (size = value), { number: true })}
        />
      {/each}
    </p>
  {/each}<button type="button" onclick={() => (rows = [...rows].reverse())}>Reverse</button
  ><button type="button" onclick={() => (rows = ["b"])}>Drop</button
  ><button type="button" onclick={() => (rows = ["a", "b"])}>Restore</button
  ><output>[{size}]</output>
</section>
