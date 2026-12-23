<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { modelText } from "./_unframework/modelText.svelte";
  import { scopeAttributes } from "./_unframework/scopeAttributes";
  import { untrack } from "svelte";
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  interface ModelChannelProps {
    name: string;
  }

  type Props = Omit<
    HTMLInputAttributes,
    "name" | "value" | "children" | "class" | "style" | "ref"
  > &
    ModelChannelProps & {
      value?: number;
      class?: ClassValue;
      style?: string;
      ref?: HTMLElementTagNameMap["label"] | null;
    };

  let {
    name,
    value = $bindable(0),
    class: className,
    style,
    ref = $bindable(null),
    ...rest
  }: Props = $props();

  const valueField = { value: untrack(() => value) };

  /** What the consumer passes, but the scope attributes the root keeps. */
  function restAttributes(props: object): Record<string, unknown> {
    return Object.fromEntries(
      Object.entries(props).filter(([name]) => !name.startsWith("data-uf-")),
    );
  }
</script>

<label
  bind:this={ref}
  {...scopeAttributes(rest)}
>{name} <input
  type="range"
  {...valueField} {@attach modelText(() => value, (value) => (value = value), { number: true })}
  class={className}
  {style}
  {...restAttributes(rest)}
/></label>
