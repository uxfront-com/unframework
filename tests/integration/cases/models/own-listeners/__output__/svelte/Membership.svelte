<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Filters from "./Filters.svelte";
  import Pledge from "./Pledge.svelte";
  import Reminder from "./Reminder.svelte";
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let agree = $state(false);
  let plan = $state("monthly");
  let size = $state("s");
  let name = $state("");
  let notes = $state("");
  let seats = $state<number | string>(1);
  let code = $state("");
  let alerts = $state(false);
  let log = $state.raw<string[]>([]);

  function record(line: string) {
    log = [...log, line];
  }

  function named(event: Event) {
    const field = event.currentTarget as HTMLInputElement;
    record(`name ${name} ${field.value}`);
  }

  const seatsField = { value: untrack(() => seats) };
  const codeField = { value: untrack(() => code) };
</script>

<section aria-label="Membership" class={className} {style} bind:this={ref} {...attributes}>
  <label><input type="checkbox" bind:checked={agree} onchange={() => record(`agree ${agree}`)} />Agree</label
  ><label><input type="radio" name="plan" value="monthly" bind:group={plan} />Monthly</label
  ><label><input
    type="radio"
    name="plan"
    value="yearly"
    onchange={() => record(`plan ${plan}`)}
    bind:group={plan}
  />Yearly</label
  ><label>Size<select
    bind:value={size}
    onchange={() => record(`size ${size}`)}
  ><option value="s">Small</option><option value="l">Large</option></select></label
  ><label>Name<input type="text" bind:value={name} oninput={named} /></label
  ><label>Notes<textarea
    bind:value={notes}
    oninput={() => {
      if (notes === "") return;
      record(`notes ${notes}`);
    }}
  ></textarea></label
  ><label>Seats<input
    type="text"
    {...seatsField} {@attach modelText(() => seats, (value) => (seats = value), { number: true })}
    oninput={() => record(`seats ${typeof seats} ${seats}`)}
  /></label
  ><label>Code<input
    type="text"
    {...codeField} {@attach modelText(() => code, (value) => (code = value), { trim: true })}
    oninput={() => record(`code [${code}]`)}
  /></label
  ><label><input
    type="checkbox"
    bind:checked={alerts}
    onchange={async () => {
      record(`alerts ${alerts}`);
      await Promise.resolve();
    }}
  />Alerts</label
  ><Pledge onheard={record} onchange={() => record("consumer")}
  /><Reminder onheard={record} onchange={() => record("reminded")} /><Filters onheard={record}
  /><output>{String(agree)}, {plan}, {size}, {name}, {notes}, {seats}, {code}, {String(alerts)}</output
  ><ol aria-label="Log">
    {#each log as line, index (index)}
      <li>{line}</li>
    {/each}
  </ol>
</section>
