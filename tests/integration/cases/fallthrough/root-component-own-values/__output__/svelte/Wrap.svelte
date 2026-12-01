<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Accent from "./Accent.svelte";
  import type { ComponentProps } from "svelte";
  import type { ClassValue } from "svelte/elements";

  type Props = Omit<
    ComponentProps<typeof Accent>,
    "text" | "children" | "class" | "style" | "ref"
  > & {
    text: string;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["button"] | null;
  };

  let {
    text,
    class: className,
    style,
    ref = $bindable(null),
    value = $bindable("idle"),
    ...attributes
  }: Props = $props();
</script>

<Accent {text} class={className} {style} bind:ref bind:value {...attributes} />
