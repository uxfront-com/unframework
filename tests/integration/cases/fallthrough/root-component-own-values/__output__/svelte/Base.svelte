<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { Tone } from "./tone";
  import type { ClassValue, HTMLButtonAttributes } from "svelte/elements";

  type Props = Omit<
    HTMLButtonAttributes,
    "text" | "tone" | "onclick" | "value" | "children" | "class" | "style" | "ref"
  > & {
    text: string;
    tone?: Tone;
    onclick?: (count: number) => void;
    value?: string;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["button"] | null;
  };

  let {
    text,
    tone = "plain",
    onclick,
    value = $bindable("idle"),
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();

  function press() {
    value = "pressed";
    onclick?.(42);
  }
</script>

<button
  type="button"
  class={["base own", className]}
  data-tone={tone}
  onclick={press}
  {style}
  bind:this={ref}
  {...attributes}
>{text}: {value}</button>
