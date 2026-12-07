<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Toggle from "./Toggle.svelte";
  import type { ComponentProps } from "svelte";
  import type { ClassValue } from "svelte/elements";

  type Props = Omit<
    ComponentProps<typeof Toggle>,
    "label" | "children" | "class" | "style" | "ref" | "size"
  > &
    Partial<Pick<ComponentProps<typeof Toggle>, "size">> & {
      label: string;
      class?: ClassValue;
      style?: string;
      ref?: HTMLElementTagNameMap["input"] | null;
    };

  let { label, class: className, style, ref = $bindable(null), ...attributes }: Props = $props();
</script>

<Toggle size="lg" {label} class={["primary", className]} {style} bind:ref {...attributes} />
