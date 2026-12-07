<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import ControlBase from "./ControlBase.svelte";
  import ShellBase from "./ShellBase.svelte";
  import { scopeAttributes } from "./_unframework/scopeAttributes";
  import type { ClassValue, HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<
    HTMLInputAttributes,
    "size" | "label" | "children" | "class" | "style" | "ref"
  > & {
    size: "sm" | "lg";
    label: string;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["input"] | null;
  };

  let { size, label, class: className, style, ref = $bindable(null), ...rest }: Props = $props();

  /** What the consumer passes, but the scope attributes the root keeps. */
  function restAttributes(props: object): Record<string, unknown> {
    return Object.fromEntries(
      Object.entries(props).filter(([name]) => !name.startsWith("data-uf-")),
    );
  }
</script>

<ShellBase class={[`toggle toggle-${size}`, className]} {style} {...scopeAttributes(rest)}>
  <ControlBase class="toggle-field" bind:ref {...restAttributes(rest)} /><span>{label}</span>
</ShellBase>
