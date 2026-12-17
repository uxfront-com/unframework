<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Late from "./Late.svelte";
  import type { ComponentProps } from "svelte";
  import type { ClassValue } from "svelte/elements";

  type Props = Omit<
    ComponentProps<typeof Late>,
    "name" | "children" | "class" | "style" | "ref"
  > & {
    name: string;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["a" | "button"] | null;
  };

  let { name, class: className, style, ref = $bindable(null), ...attributes }: Props = $props();
</script>

<Late {name} popover="auto" class={className} {style} bind:ref {...attributes} />
