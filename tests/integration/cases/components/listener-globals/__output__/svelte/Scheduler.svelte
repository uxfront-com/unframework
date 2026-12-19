<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Saver from "./Saver.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let log = $state.raw<string[]>([]);

  function record(line: string) {
    log = [...log, line];
  }
</script>

<section aria-label="Scheduler" class={className} {style} bind:this={ref} {...attributes}>
  <Saver label="Later" onsave={(label) => setTimeout(() => record(`timer ${label}`), 0)}
  /><Saver
    label="Soon"
    onsave={(label) => {
      record(`now ${label}`);
      requestAnimationFrame(() => record(`frame ${label}`));
    }}
  /><Saver label="Native" onclick={() => setTimeout(() => record("timer click"), 0)}
  /><Saver label="Plain" onsave={(label) => record(`plain ${label}`)}
  /><ol aria-label="Log">
    {#each log as entry, index (index)}
      <li>{entry}</li>
    {/each}
  </ol>
</section>
