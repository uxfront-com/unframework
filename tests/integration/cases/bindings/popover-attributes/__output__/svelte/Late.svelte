<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { later } from "./later";
  import { untrack } from "svelte";
  import type {
    ClassValue,
    DOMAttributes,
    HTMLAnchorAttributes,
    HTMLButtonAttributes,
  } from "svelte/elements";

  type Props = Omit<
    HTMLAnchorAttributes & HTMLButtonAttributes,
    | "name"
    | "link"
    | "children"
    | "class"
    | "style"
    | "ref"
    | keyof DOMAttributes<HTMLElementTagNameMap["a" | "button"]>
  > &
    Omit<DOMAttributes<HTMLElementTagNameMap["a" | "button"]>, "children"> & {
      name: string;
      link?: boolean;
      class?: ClassValue;
      style?: string;
      ref?: HTMLElementTagNameMap["a" | "button"] | null;
    };

  let {
    name,
    link,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();

  const text = await untrack(() => later(name));
</script>

<svelte:element
  this={link ? "a" : "button"}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
>{text}</svelte:element>
