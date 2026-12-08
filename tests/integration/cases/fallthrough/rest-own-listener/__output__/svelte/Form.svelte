<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Box from "./Box.svelte";
  import Check from "./Check.svelte";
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

  function change(name: string, event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    record(`${name}: change on ${target.localName} checked=${target.checked}`);
  }
</script>

<section aria-label="Form" class={className} {style} bind:this={ref} {...attributes}>
  <Check
    label="Agree"
    title="Agree to the terms"
    ontoggled={() => record("agree: toggled")}
    onchange={(event) => change("agree", event)}
  /><Box
    label="Subscribe"
    title="Subscribe to the newsletter"
    ontoggled={() => record("subscribe: toggled")}
    onchange={(event) => change("subscribe", event)}
  /><ol aria-label="Log">
    {#each log as entry, index (index)}
      <li>{entry}</li>
    {/each}
  </ol>
</section>
