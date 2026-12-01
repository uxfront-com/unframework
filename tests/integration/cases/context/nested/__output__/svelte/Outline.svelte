<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Level from "./Level.svelte";
  import type { ComponentProps } from "svelte";
  import type { ClassValue } from "svelte/elements";

  type Props = Omit<
    ComponentProps<typeof Level>,
    "children" | "class" | "style" | "ref" | "title"
  > &
    Partial<Pick<ComponentProps<typeof Level>, "title">> & {
      class?: ClassValue;
      style?: string;
      ref?: HTMLElementTagNameMap["section"] | null;
    };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();
</script>

<Level title="Book" class={className} {style} bind:ref {...attributes}>
  <Level title="Part"><Level title="Chapter" /></Level><Level title="Appendix" />
</Level>
