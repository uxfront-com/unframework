<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import LateInput from "./LateInput.svelte";
  import type { ComponentProps } from "svelte";
  import type { ClassValue } from "svelte/elements";

  type Props = Omit<
    ComponentProps<typeof LateInput>,
    "children" | "class" | "style" | "ref" | "hint"
  > &
    Partial<Pick<ComponentProps<typeof LateInput>, "hint">> & {
      class?: ClassValue;
      style?: string;
      ref?: HTMLElementTagNameMap["input"] | null;
    };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();
</script>

<LateInput
  hint="Late"
  {...{ popovertarget: "tips" }}
  class={className}
  {style}
  bind:ref
  {...attributes}
/>
