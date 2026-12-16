<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, HTMLLabelAttributes } from "svelte/elements";

  type Props = Omit<
    HTMLLabelAttributes,
    "onheard" | "town" | "children" | "class" | "style" | "ref"
  > & {
    onheard?: (line: string) => void;
    town?: string;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["label"] | null;
  };

  let {
    onheard,
    town = $bindable(""),
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();

  const townField = { value: untrack(() => town) };
</script>

<label
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
>Town<input
  type="text"
  {...townField} {@attach modelText(() => town, (value) => (town = value), { lazy: true })}
  onchange={() => onheard?.(`town ${town}`)}
/></label>
