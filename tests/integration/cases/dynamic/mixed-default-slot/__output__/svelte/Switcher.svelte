<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Plain from "./Plain.svelte";
  import Rows from "./Rows.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let wide = $state(false);

  const Component = $derived(wide ? Rows : Plain);
</script>

<section aria-label="Switcher" class={className} {style} bind:this={ref} {...attributes}>
  <Component items={["one", "two"]}>
    <em>fill</em>
  </Component
  ><button type="button" onclick={() => (wide = !wide)}>Switch</button>
</section>
