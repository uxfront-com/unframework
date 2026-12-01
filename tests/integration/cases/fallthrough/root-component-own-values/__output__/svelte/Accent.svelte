<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Base from "./Base.svelte";
  import type { Tone } from "./tone";
  import type { ComponentProps } from "svelte";
  import type { ClassValue } from "svelte/elements";

  type Props = Omit<
    ComponentProps<typeof Base>,
    "text" | "onpressed" | "children" | "class" | "style" | "ref"
  > & {
    text: string;
    onpressed?: () => void;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["button"] | null;
  };

  let {
    text,
    onpressed,
    class: className,
    style,
    ref = $bindable(null),
    value = $bindable("idle"),
    onclick,
    ...attributes
  }: Props = $props();

  let mood = $state.raw<Tone>("loud");
</script>

<Base
  {text}
  tone={mood}
  onclick={(count) => {
    onpressed?.();
    onclick?.(count);
  }}
  class={className}
  {style}
  bind:ref
  bind:value
  {...attributes}
/>
