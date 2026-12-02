<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts" module>
  export interface ProductClipProps {
    inline: boolean;
  }
</script>

<script lang="ts">
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["figure"],
    "inline" | "children" | "class" | "style" | "ref"
  > &
    ProductClipProps & {
      class?: ClassValue;
      style?: string;
      ref?: HTMLElementTagNameMap["figure"] | null;
    };

  let { inline, class: className, style, ref = $bindable(null), ...attributes }: Props = $props();
</script>

<figure class={["product-clip", className]} {style} bind:this={ref} {...attributes}>
  <video playsinline={inline} width="320" height="180" aria-label="Product clip"></video
  ><figcaption>The desk, assembled in two minutes.</figcaption>
</figure>
