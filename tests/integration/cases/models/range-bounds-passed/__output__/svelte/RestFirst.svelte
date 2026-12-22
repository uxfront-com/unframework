<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { modelText } from "./_unframework/modelText.svelte";
  import { scopeAttributes } from "./_unframework/scopeAttributes";
  import { untrack } from "svelte";
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  interface RestFirstProps {
    name: string;
    start: number;
  }

  type Props = Omit<
    HTMLInputAttributes,
    "name" | "start" | "children" | "class" | "style" | "ref"
  > &
    RestFirstProps & {
      class?: ClassValue;
      style?: string;
      ref?: HTMLElementTagNameMap["label"] | null;
    };

  let { name, start, class: className, style, ref = $bindable(null), ...rest }: Props = $props();

  let level = $state(untrack(() => start));

  const levelField = { value: untrack(() => level) };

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
  {...levelField} {@attach modelText(() => level, (value) => (level = value), { number: true })}
  class={className}
  {style}
  {...restAttributes(rest)}
/></label>
