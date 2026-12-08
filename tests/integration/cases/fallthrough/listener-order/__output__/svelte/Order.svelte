<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Box from "./Box.svelte";
  import { once } from "./_unframework/once";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";
  import { on } from "svelte/events";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let agreed = $state(false);
  let log = $state.raw<string[]>([]);

  function record(line: string) {
    log = [...log, line];
  }
</script>

<section aria-label="Order" class={className} {style} bind:this={ref} {...attributes}>
  <form aria-label="Choices" onchange={() => record("form change")}>
    <input
      type="checkbox"
      aria-label="A"
      bind:checked={agreed}
      onchange={() => record(`a own ${agreed}`)}
    /><input
      type="checkbox"
      aria-label="B"
      {@attach (node) => on(node, "change", () => record("b one"))}
      {@attach (node) => on(node, "change", once(() => record("b once")))}
    /><Box label="C" onpress={() => record("c own")} onclick={(event) => event.preventDefault()} />
  </form
  ><ol aria-label="Log">
    {#each log as entry, index (index)}
      <li>{entry}</li>
    {/each}
  </ol>
</section>
