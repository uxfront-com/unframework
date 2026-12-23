<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Handle from "./Handle.svelte";
  import Nickname from "./Nickname.svelte";
  import Town from "./Town.svelte";
  import { modelText } from "./_unframework/modelText.svelte";
  import { once } from "./_unframework/once";
  import { untrack } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";
  import { on } from "svelte/events";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let city = $state("");
  let code = $state("");
  let about = $state("");
  let seats = $state<number | string>(1);
  let town = $state("");
  let handle = $state("");
  let log = $state.raw<string[]>([]);

  function record(line: string) {
    log = [...log, line];
  }

  const cityField = { value: untrack(() => city) };
  const codeField = { value: untrack(() => code) };
  const seatsField = { value: untrack(() => seats) };
</script>

<section aria-label="Trip" class={className} {style} bind:this={ref} {...attributes}>
  <label>City<input
    type="text"
    {...cityField} {@attach modelText(() => city, (value) => (city = value), { lazy: true })}
    onchange={() => record(`city ${city}`)}
  /></label
  ><label>Code<input
    type="text"
    {...codeField} {@attach modelText(() => code, (value) => (code = value), { lazy: true })}
    onchange={() => {
      code = code.toUpperCase();
    }}
  /></label
  ><label>About<textarea
    value={untrack(() => about)} {@attach modelText(() => about, (value) => (about = value), { lazy: true })}
    {@attach (node) => on(node, "change", once(() => record(`first about ${about}`)))}
    {@attach (node) => on(node, "change", () => record(`about ${about}`))}
  ></textarea></label
  ><label>Seats<input
    type="number"
    {...seatsField} {@attach modelText(() => seats, (value) => (seats = value), { lazy: true, number: true })}
    onchange={() => record(`seats ${Number(seats) + 1}`)}
  /></label
  ><Town bind:town onheard={record}
  /><Nickname onheard={record} oninput={() => record("consumer")}
  /><Handle bind:handle oninput={() => record(`handle ${handle}`)}
  /><output>{city}, {code}, {about}, {seats}, {town}, {handle}</output
  ><ol aria-label="Log">
    {#each log as line, index (index)}
      <li>{line}</li>
    {/each}
  </ol>
</section>
