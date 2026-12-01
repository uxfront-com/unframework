<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Base from "./Base.svelte";
  import type { ComponentProps } from "svelte";
  import type { ClassValue } from "svelte/elements";

  type Props = Omit<
    ComponentProps<typeof Base>,
    "href" | "text" | "children" | "class" | "style" | "ref"
  > & {
    href?: string;
    text: string;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["a" | "button"] | null;
  };

  let {
    href,
    text,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<Base {href} {text} class={["primary", className]} {style} bind:ref {...attributes} />
