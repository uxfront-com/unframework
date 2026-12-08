<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Check from "./Check.svelte";
  import Choice from "./Choice.svelte";
  import Toggle from "./Toggle.svelte";
  import type { ClassValue, HTMLFormAttributes } from "svelte/elements";

  type Props = Omit<HTMLFormAttributes, "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["form"] | null;
  };

  let { class: className, style, ref = $bindable(null), onchange, ...attributes }: Props = $props();

  const sizes = ["S", "M"];
  let log = $state.raw<string[]>([]);

  function record(line: string) {
    log = [...log, line];
  }

  function input(name: string, event: Event) {
    record(`${name}: input on ${(event.currentTarget as Element).localName}`);
  }

  function change(name: string, event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    record(`${name}: change on ${target.localName} checked=${target.checked}`);
  }
</script>

<form
  aria-label="Settings"
  onchange={(event) => {
    record("form change");
    onchange?.(event);
  }}
  class={className}
  {style}
  bind:this={ref}
  {...attributes}
>
  <Toggle
    label="Notify"
    oninput={(event) => input("notify", event)}
    onchange={(event) => change("notify", event)}
  />{#each sizes as size (size)}
    <Choice
      value={size}
      onpick={(value) => record(`pick ${value}`)}
      onchange={(event) => change(size, event)}
    />
  {/each}<Check
    label="Agree"
    oninput={(event) => input("agree", event)}
    onchange={(event) => change("agree", event)}
  /><Toggle
    label="Muted"
    onclick={(event) => event.preventDefault()}
    onchange={(event) => change("muted", event)}
  /><ol aria-label="Log">
    {#each log as entry, index (index)}
      <li>{entry}</li>
    {/each}
  </ol>
</form>
