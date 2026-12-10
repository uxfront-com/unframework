<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Memo from "./Memo.svelte";
  import Relay from "./Relay.svelte";
  import Titled from "./Titled.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["div"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["div"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let on = $state(false);
</script>

<div class={["fills", className]} {style} bind:this={ref} {...attributes}>
  <Memo label="None" /><Memo label="Space" /><Memo label="Null" /><Memo label="Undefined"
  /><Memo label="Fragment" /><Memo label="Returns null"
  /><Memo label="Ternary">
    {#if on}
      <p>Ternary on</p>
    {/if}
  </Memo
  ><Memo label="And">
    {#if on}
      <p>And on</p>
    {/if}
  </Memo
  ><Memo label="Text">{on ? "Text on" : ""}</Memo
  ><Relay label="Relay filled"><p>Relayed body</p></Relay><Relay label="Relay empty"
  /><Titled label="Titled filled"><h3>Relayed title</h3></Titled><Titled label="Titled empty"
  /><button type="button" onclick={() => (on = true)}>Turn on</button>
</div>
