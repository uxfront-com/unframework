<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts" module>
  export interface CookieNoticeProps {
    closedBy: "any" | "closerequest" | "none";
  }
</script>

<script lang="ts">
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["div"],
    "closedBy" | "children" | "class" | "style" | "ref"
  > &
    CookieNoticeProps & {
      class?: ClassValue;
      style?: string;
      ref?: HTMLElementTagNameMap["div"] | null;
    };

  let { closedBy, class: className, style, ref = $bindable(null), ...attributes }: Props = $props();
</script>

<div class={["cookie-notices", className]} {style} bind:this={ref} {...attributes}>
  <dialog open closedby="any" aria-label="Tip" style="position: static">
    <p>Press Escape or click outside to close this tip.</p>
  </dialog
  ><dialog open closedby={closedBy} aria-label="Cookies" style="position: static">
    <p>We use cookies to remember your settings.</p>
  </dialog>
</div>
