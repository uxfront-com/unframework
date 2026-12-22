<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Channel from "./Channel.svelte";
  import Fader from "./Fader.svelte";
  import LazyFader from "./LazyFader.svelte";
  import ModelChannel from "./ModelChannel.svelte";
  import ModelFader from "./ModelFader.svelte";
  import RestFirst from "./RestFirst.svelte";
  import type { ClassValue, HTMLFormAttributes } from "svelte/elements";

  type Props = Omit<HTMLFormAttributes, "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["form"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let top = $state(200);
  let low = $state(-50);
  let fine = $state(0.5);
  let bus = $state(150);
  let aux = $state(150);
  let rows = $state.raw([{ id: 1, top: 199 }]);
</script>

<form aria-label="Desk" class={className} {style} bind:this={ref} {...attributes}>
  <Fader aria-label="Max, root" start={150} max={top}
  /><Fader aria-label="Min, root" start={-20} min={low}
  /><Fader aria-label="Step, root" start={2.5} step={fine}
  /><Fader aria-label="Static max, root" start={150} max="200"
  /><LazyFader aria-label="Lazy, root" start={150} max={top}
  /><Channel name="Max, rest" start={150} max={top}
  /><Channel name="Min, rest" start={-20} min={low}
  /><Channel name="Step, rest" start={2.5} step={fine}
  /><RestFirst name="Max, rest first" start={150} max={top}
  />{#each rows as row (row.id)}
    <Fader aria-label="Row, root" start={150} max={row.top + 1} />
  {/each}<ModelFader aria-label="Model, root" bind:value={bus} max={top}
  /><ModelChannel name="Model, rest" bind:value={aux} max={top} /><output>{bus} {aux}</output>
</form>
