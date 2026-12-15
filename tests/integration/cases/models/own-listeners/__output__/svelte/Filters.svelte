<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { modelText } from "./_unframework/modelText.svelte";
  import { once } from "./_unframework/once";
  import { untrack } from "svelte";
  import type { ClassValue, HTMLFieldsetAttributes } from "svelte/elements";
  import { on } from "svelte/events";

  type Props = Omit<HTMLFieldsetAttributes, "onheard" | "children" | "class" | "style" | "ref"> & {
    onheard?: (line: string) => void;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["fieldset"] | null;
  };

  let { onheard, class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let muted = $state(false);
  let query = $state("");
  let alias = $state("");

  const aliasField = { value: untrack(() => alias) };
</script>

<fieldset class={className} {style} bind:this={ref} {...attributes}>
  <legend>Filters</legend
  ><label><input
    type="checkbox"
    bind:checked={muted}
    {@attach (node) => on(node, "change", () => onheard?.(`muted ${muted}`))}
    {@attach (node) => on(node, "change", once(() => onheard?.(`first muted ${muted}`)))}
  />Muted</label
  ><label>Query<input
    type="text"
    {@attach (node) => on(node, "input", once(() => onheard?.(`first query ${query}`)))}
    bind:value={query}
    {@attach (node) => on(node, "input", () => onheard?.(`query ${query}`))}
  /></label
  ><label>Alias<input
    type="text"
    {...aliasField} {@attach modelText(() => alias, (value) => (alias = value), { trim: true })}
    {@attach (node) => on(node, "input", once(() => onheard?.(`first alias ${alias}`)))}
  /></label
  ><p>{String(muted)}, {query}, {alias}</p>
</fieldset>
