<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue, HTMLAnchorAttributes } from "svelte/elements";

  type Props = Omit<
    HTMLAnchorAttributes,
    "label" | "href" | "children" | "class" | "style" | "ref"
  > & {
    label: string;
    href: string;
    children?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["a"] | null;
  };

  let {
    label,
    href,
    children,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<a
  class={["page quiet", className]}
  {href}
  {style}
  bind:this={ref}
  {...attributes}
>{label}{@render children?.()}</a>
