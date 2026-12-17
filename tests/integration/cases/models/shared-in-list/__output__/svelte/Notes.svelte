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

  let title = $state("");
  let place = $state("Rome");
  let count = $state<number | string>(1);
  let story = $state("");
  const rows = ["a", "b"];

  const titleField = { value: untrack(() => title) };
  const placeField = { value: untrack(() => place) };
  const countField = { value: untrack(() => count) };
</script>

<section aria-label="Notes" class={className} {style} bind:this={ref} {...attributes}>
  {#each rows as row (row)}
    <p>
      <input
        aria-label={`Title ${row}`}
        {...titleField} {@attach modelText(() => title, (value) => (title = value), { trim: true })}
      /><input
        aria-label={`Place ${row}`}
        {...placeField} {@attach modelText(() => place, (value) => (place = value), { lazy: true })}
      /><input
        aria-label={`Count ${row}`}
        {...countField} {@attach modelText(() => count, (value) => (count = value), { number: true })}
      /><textarea
        aria-label={`Story ${row}`}
        value={untrack(() => story)} {@attach modelText(() => story, (value) => (story = value), { trim: true })}
      ></textarea>
    </p>
  {/each}<output>[{title}] [{place}] [{count}] [{story}]</output>
</section>
