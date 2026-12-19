<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Forward from "./Forward.svelte";
  import ObjectForward from "./ObjectForward.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["div"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["div"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();
</script>

<div class={className} {style} bind:this={ref} {...attributes}>
  <Forward id="forwarded" data-extra="yes">Run</Forward
  ><ObjectForward id="object" data-extra="yes">Go</ObjectForward
  ><Forward id="empty" data-extra="yes" />
</div>
