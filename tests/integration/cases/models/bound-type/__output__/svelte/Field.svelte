<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts" module>
  export type FieldType = "text" | "email" | "password" | "search" | "tel" | "url";
</script>

<script lang="ts">
  import type { ClassValue, HTMLLabelAttributes } from "svelte/elements";

  type Props = Omit<
    HTMLLabelAttributes,
    "label" | "type" | "value" | "children" | "class" | "style" | "ref"
  > & {
    label: string;
    type: FieldType;
    value?: string;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["label"] | null;
  };

  let {
    label,
    type,
    value = $bindable(""),
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<label
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
>{label} <input {type} bind:value /></label>
