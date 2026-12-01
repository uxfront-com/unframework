<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Accent from "./Accent.svelte";
  import Wrap from "./Wrap.svelte";
  import type { Tone } from "./tone";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let override = $state.raw<Tone | undefined>(undefined);
  let log = $state("");
</script>

<section aria-label="Panel" class={className} {style} bind:this={ref} {...attributes}>
  <Accent
    text="Four"
    tone={override}
    onpressed={() => (log = log + "pressed ")}
    onclick={(count) => (log = log + String(count))}
  /><Accent text="Five" /><Wrap text="Six"
  /><Wrap
    text="Seven"
    tone={override}
    onpressed={() => (log = log + "pressed ")}
    onclick={(count) => (log = log + String(count))}
  /><button type="button" onclick={() => (override = "soft")}>Soften</button
  ><p>Log: {log}</p>
</section>
