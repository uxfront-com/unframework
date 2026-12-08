<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import CheckControl from "./CheckControl.svelte";
  import { scopeAttributes } from "./_unframework/scopeAttributes";
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<
    HTMLInputAttributes,
    "label" | "ontoggled" | "checked" | "children" | "class" | "style" | "ref"
  > & {
    label: string;
    ontoggled?: () => void;
    checked?: boolean;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let {
    label,
    ontoggled,
    checked = $bindable(false),
    class: className,
    style,
    ref = $bindable(null),
    onchange,
    ...rest
  }: Props = $props();

  /** What the consumer passes, but the scope attributes the root keeps. */
  function restAttributes(props: object): Record<string, unknown> {
    return Object.fromEntries(
      Object.entries(props).filter(([name]) => !name.startsWith("data-uf-")),
    );
  }
</script>

<label class={["check", className]} {style} {...scopeAttributes(rest)}>
  <CheckControl
    bind:checked
    title="Check's own"
    onchange={(event) => {
      ontoggled?.();
      onchange?.(event);
    }}
    bind:ref
    {...restAttributes(rest)}
  /><span>{label}</span>
</label>
