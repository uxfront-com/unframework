<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { modelText } from "./_unframework/modelText.svelte";
  import { useRefusal } from "./useRefusal.svelte";
  import { onMount, untrack } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let promo = $state("");
  let alias = $state("");
  let street = $state("");
  let city = $state("");
  let topics = $state.raw<string[]>(["news"]);
  const refusal = useRefusal(
    () => promo,
    (typed) => {
      if (typed !== "SPRING") {
        promo = "";
      }
    },
  );

  function refuseAlias() {
    alias = "";
  }

  onMount(() => {
    document.addEventListener("input", refuseAlias);
  });

  onMount(() => () => {
    document.removeEventListener("input", refuseAlias);
  });

  const streetField = { value: untrack(() => street) };
</script>

<section aria-label="Signup" class={className} {style} bind:this={ref} {...attributes}>
  <input type="text" aria-label="Promo" bind:value={promo}
  /><input type="text" aria-label="Alias" bind:value={alias}
  /><input
    type="text"
    aria-label="Street"
    {...streetField} {@attach modelText(() => street, (value) => (street = value), { lazy: true })}
  /><input type="text" aria-label="City" bind:value={city} onfocus={() => { street = ""; }}
  /><select multiple aria-label="Topics" bind:value={topics} onclick={() => { topics = ["news"]; }}>
    <option value="news">News</option
    ><option value="offers">Offers</option>
  </select
  ><output>[{promo}] [{alias}] [{street}] [{city}] [{topics.join(", ")}]</output
  ><p>Refusals: {refusal.refusals}</p>
</section>
