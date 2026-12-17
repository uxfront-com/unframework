<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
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

  let one = $state<number | string>(1);
  let both = $state<number | string>(1);
  let story = $state("");
  let oneField: HTMLInputElement | null = null;
  let bothField: HTMLInputElement | null = null;
  let storyField: HTMLTextAreaElement | null = null;
  let held = $state("");

  function check() {
    held = [bothField?.tagName, storyField?.tagName].join(" ");
  }

  const oneField_1 = { value: untrack(() => one) };
  const bothField_1 = { value: untrack(() => both) };
</script>

<section aria-label="Owned" class={className} {style} bind:this={ref} {...attributes}>
  <OneRowSlot label="Row">
    <input
      type="number"
      aria-label="One"
      bind:this={oneField}
      {...oneField_1} {@attach modelText(() => one, (value) => (one = value), { number: true })}
    />
  </OneRowSlot
  ><TwiceSlot label="Twice">
    <input
      type="number"
      aria-label="Both"
      bind:this={bothField}
      {...bothField_1} {@attach modelText(() => both, (value) => (both = value), { number: true })}
    />
  </TwiceSlot
  ><TwiceSlot label="Pages">
    <textarea
      aria-label="Story"
      bind:this={storyField}
      value={untrack(() => story)} {@attach modelText(() => story, (value) => (story = value), { trim: true })}
    ></textarea>
  </TwiceSlot
  ><button type="button" onclick={() => oneField?.focus()}>Focus</button
  ><button type="button" onclick={check}>Check</button
  ><output>[{one}] [{both}] [{story}] {held}</output>
</section>
