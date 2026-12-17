<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts" module>
  export interface SharedFieldProps {
    part: "rows" | "notes" | "grid" | "slots" | "owned" | "faded";
  }
</script>

<script lang="ts">
  import Faded from "./Faded.svelte";
  import Grid from "./Grid.svelte";
  import Notes from "./Notes.svelte";
  import Owned from "./Owned.svelte";
  import Rows from "./Rows.svelte";
  import Slots from "./Slots.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["main"], "part" | "children" | "class" | "style" | "ref"> &
    SharedFieldProps & {
      class?: ClassValue;
      style?: string;
      ref?: HTMLElementTagNameMap["main"] | null;
    };

  let { part, class: className, style, ref = $bindable(null), ...attributes }: Props = $props();
</script>

<main class={className} {style} bind:this={ref} {...attributes}>
  {#if part === "rows"}
    <Rows />
  {/if}{#if part === "notes"}
    <Notes />
  {/if}{#if part === "grid"}
    <Grid />
  {/if}{#if part === "slots"}
    <Slots />
  {/if}{#if part === "owned"}
    <Owned />
  {/if}{#if part === "faded"}
    <Faded />
  {/if}
</main>
