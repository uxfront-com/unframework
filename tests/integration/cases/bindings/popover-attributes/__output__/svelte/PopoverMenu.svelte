<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts" module>
  export interface PopoverMenuProps {
    mode?: "auto" | "manual";
    target?: string;
    action?: "toggle" | "show" | "hide";
  }
</script>

<script lang="ts">
  import LateField from "./LateField.svelte";
  import LateRoot from "./LateRoot.svelte";
  import Opener from "./Opener.svelte";
  import Panel from "./Panel.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["div"],
    "mode" | "target" | "action" | "children" | "class" | "style" | "ref"
  > &
    PopoverMenuProps & {
      class?: ClassValue;
      style?: string;
      ref?: HTMLElementTagNameMap["div"] | null;
    };

  let {
    mode,
    target,
    action,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<div class={["menus", className]} {style} bind:this={ref} {...attributes}>
  <button type="button" popovertarget="tips" popovertargetaction="toggle">Tips</button
  ><div id="tips" popover="auto">Press Escape to close.</div
  ><input
    type="button"
    value="Open"
    {...{ popovertarget: target }}
    {...{ popovertargetaction: action }}
  /><button type="button" popovertarget={target} popovertargetaction={action}>Bound</button
  ><input
    type="button"
    value="Static"
    {...{ popovertarget: "tips" }}
    {...{ popovertargetaction: "toggle" }}
  /><input {...{ popovertarget: target }} aria-label="bare"
  /><Opener label="Passed" {...{ popovertarget: target }} {...{ popovertargetaction: "show" }}
  /><Opener label="Panel" popover={mode}
  /><div popover="manual">Bare</div
  ><Panel label="Rest" id="rest" title="From the consumer"
  /><Panel label="Manual" popover="manual"
  /><LateRoot name="Late" link={true} id="late" title="From the consumer"
  /><LateField id="field" aria-label="Late field"
  /><div id="news" popover={mode}>News</div>
</div>
