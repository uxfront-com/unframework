<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Field from "./Field.svelte";
  import Minimal from "./Minimal.svelte";
  import PrimaryToggle from "./PrimaryToggle.svelte";
  import Toggle from "./Toggle.svelte";
  import type { ClassValue, HTMLFormAttributes } from "svelte/elements";

  type Props = Omit<HTMLFormAttributes, "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["form"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let focuses = $state(0);
  let minimal = $state<HTMLInputElement | null>(null);
  let toggle = $state<HTMLInputElement | null>(null);
  let primary = $state<HTMLInputElement | null>(null);
</script>

<form aria-label="Settings" class={className} {style} bind:this={ref} {...attributes}>
  <p id="settings-hint">Applies at once.</p
  ><Minimal
    bind:ref={minimal}
    size="sm"
    id="minimal"
    aria-label="Minimal"
    aria-describedby="settings-hint"
    data-test="minimal"
    class="wide"
    style="margin-top: 4px"
    onfocus={() => focuses++}
  /><Toggle
    bind:ref={toggle}
    size="sm"
    label="Toggle"
    id="toggle"
    aria-describedby="settings-hint"
    data-test="toggle"
    class="wide"
    style="margin-top: 4px"
    onfocus={() => focuses++}
  /><PrimaryToggle
    bind:ref={primary}
    label="Primary"
    id="primary"
    aria-describedby="settings-hint"
    data-test="primary"
    class="wide"
    style="margin-top: 4px"
    onfocus={() => focuses++}
  /><Field
    label="Name"
    id="name"
    aria-describedby="settings-hint"
    data-test="name"
    class="wide"
    style="margin-top: 4px"
    onfocus={() => focuses++}
  /><p>Focuses: {focuses}</p
  ><button type="button" onclick={() => minimal?.focus()}>Focus minimal</button
  ><button type="button" onclick={() => toggle?.focus()}>Focus toggle</button
  ><button type="button" onclick={() => primary?.focus()}>Focus primary</button>
</form>
