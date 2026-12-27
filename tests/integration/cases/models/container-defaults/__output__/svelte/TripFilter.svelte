<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { ClassValue, HTMLFieldsetAttributes } from "svelte/elements";

  type Props = Omit<
    HTMLFieldsetAttributes,
    "label" | "stops" | "dates" | "children" | "class" | "style" | "ref"
  > & {
    label: string;
    stops?: string[];
    dates?: { from: number; to: number };
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["fieldset"] | null;
  };

  let {
    label,
    stops = $bindable([]),
    dates = $bindable({ from: 1, to: 7 }),
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();

  function extend() {
    stops = [...stops, `Stop ${stops.length + 1}`];
    dates = { from: dates.from, to: dates.to + 1 };
  }
</script>

<fieldset class={className} {style} bind:this={ref} {...attributes}>
  <legend>{label}</legend
  ><p>{label}: days {dates.from} to {dates.to}, {stops.join(", ") || "direct"}</p
  ><button type="button" onclick={extend}>Extend {label}</button>
</fieldset>
