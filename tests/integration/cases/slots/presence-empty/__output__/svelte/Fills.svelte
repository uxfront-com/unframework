<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Captioned from "./Captioned.svelte";
  import Memo from "./Memo.svelte";
  import Relay from "./Relay.svelte";
  import Titled from "./Titled.svelte";
  import Whisper from "./Whisper.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["div"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["div"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let on = $state(false);
  const items = $derived(on ? ["List on"] : []);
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
  ><Memo label="List">
    {#each items as item (item)}
      <p>{item}</p>
    {/each}
  </Memo
  ><Memo label="Child">
    <Whisper show={on} />
  </Memo
  ><Relay label="Relay filled"><p>Relayed body</p></Relay><Relay label="Relay empty"
  /><Titled label="Titled filled"><h3>Relayed title</h3></Titled><Titled label="Titled empty"
  /><Captioned label="Captioned filled">
    {#snippet caption()}
      <p>Caption</p>
    {/snippet}
  </Captioned
  ><Captioned label="Captioned empty"
  /><button type="button" onclick={() => (on = true)}>Turn on</button>
</div>
