<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let note = $state<string | null>("");
</script>

<section aria-label="Sticky note" class={className} {style} bind:this={ref} {...attributes}>
  <input type="text" aria-label="Text" bind:value={note}
  /><output>{note === null ? "No note" : `Note: ${note}`}</output
  ><button type="button" onclick={() => (note = null)}>Clear</button>
</section>
