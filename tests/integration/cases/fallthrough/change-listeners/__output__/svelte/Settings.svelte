<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Check from "./Check.svelte";
  import Choice from "./Choice.svelte";
  import Toggle from "./Toggle.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  const channels = ["email", "sms"];
  const sizes = ["S", "M"];
  let log = $state.raw<string[]>([]);
  let agree = $state<HTMLInputElement | null>(null);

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

<section aria-label="Settings" class={className} {style} bind:this={ref} {...attributes}>
  <form aria-label="Notifications" onchange={() => record("form change")}>
    {#each channels as channel (channel)}
      <Toggle
        label={channel}
        oninput={(event) => input(channel, event)}
        onchange={(event) => change(channel, event)}
      />
    {/each}<Toggle
      label="Muted"
      onclick={(event) => event.preventDefault()}
      onchange={(event) => change("muted", event)}
    />
  </form
  ><Check
    bind:ref={agree}
    label="Agree"
    ontoggled={() => record(`agree toggled, ref on ${agree?.localName}`)}
    oninput={(event) => input("agree", event)}
    onchange={(event) => change("agree", event)}
  /><div role="radiogroup" aria-label="Size">
    {#each sizes as size (size)}
      <Choice
        value={size}
        onpick={(value) => record(`pick ${value}`)}
        onchange={(event) => change("size", event)}
      />
    {/each}
  </div
  ><ol aria-label="Log">
    {#each log as entry, index (index)}
      <li>{entry}</li>
    {/each}
  </ol>
</section>
