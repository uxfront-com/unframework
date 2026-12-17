<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Frame from "./Frame.svelte";
  import PhoneField from "./PhoneField.svelte";
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let note = $state("");
  let remark = $state("");
  let gift = $state(false);
  let size = $state("small");
  let floor = $state<number | string>("");
  let tag = $state("");
  let phone = $state("");

  const floorField = { value: untrack(() => floor) };
  const tagField = { value: untrack(() => tag) };
</script>

<section aria-label="Order" class={className} {style} bind:this={ref} {...attributes}>
  <div oninput={() => { note = ""; }}>
    <input type="text" aria-label="Note" bind:value={note} />
  </div
  ><Frame onedited={() => { remark = ""; }}>
    <input type="text" aria-label="Remark" bind:value={remark} />
  </Frame
  ><div onchange={() => { gift = false; }}>
    <input type="checkbox" aria-label="Gift" bind:checked={gift} />
  </div
  ><div onchange={() => { size = "small"; }}>
    <select aria-label="Size" bind:value={size}>
      <option value="small">Small</option
      ><option value="large">Large</option>
    </select>
  </div
  ><div oninput={() => { if (Number(floor) > 10) { floor = 10; } }}>
    <input
      type="number"
      aria-label="Floor"
      {...floorField} {@attach modelText(() => floor, (value) => (floor = value), { number: true })}
    />
  </div
  ><div oninput={() => { if (tag === "none") { tag = ""; } }}>
    <input
      type="text"
      aria-label="Tag"
      {...tagField} {@attach modelText(() => tag, (value) => (tag = value), { trim: true })}
    />
  </div
  ><div oninput={() => { phone = ""; }}>
    <PhoneField bind:number={phone} />
  </div
  ><output>[{note}] [{remark}] [{String(gift)}] [{size}] [{phone}]</output>
</section>
