<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Names from "./Names.svelte";
  import Rows from "./Rows.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let ordered = $state(true);
  let held = $state("");
  let fruits = $state<HTMLOListElement | HTMLUListElement | null>(null);
  let people = $state<HTMLOListElement | HTMLUListElement | null>(null);

  function read() {
    held = `${fruits?.localName}#${fruits?.id}, ${people?.localName}#${people?.id}`;
  }
</script>

<section aria-label="Page" class={className} {style} bind:this={ref} {...attributes}>
  <Rows
    rows={[{ name: "Apple" }, { name: "Pear" }]}
    {ordered}
    id="fruits"
    aria-label="Fruits"
    data-testid="fruits"
    bind:ref={fruits}
  >
    {#snippet row({ row })}
      <span>{row.name}</span>
    {/snippet}
  </Rows
  ><Names
    names={["Ada", "Grace"]}
    {ordered}
    id="people"
    aria-label="People"
    data-testid="people"
    bind:ref={people}
  /><button type="button" onclick={() => (ordered = !ordered)}>Toggle</button
  ><button type="button" onclick={read}>Read refs</button><output aria-label="Refs">{held}</output>
</section>
