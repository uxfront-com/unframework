<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let note = $state("");
  let voucher = $state("");
  let comment = $state("");
  let code = $state("");
  let seat = $state("aisle");
  let extras = $state.raw<string[]>(["tea"]);
  let floor = $state<number | string>("");
  let tag = $state("");

  let previousNote = untrack(() => note);
  $effect.pre(() => {
    if (Object.is(note, previousNote)) return;
    previousNote = note;
    untrack(() => {
      note = "";
    });
  });

  let previousComment = untrack(() => comment);
  $effect.pre(() => {
    if (Object.is(comment, previousComment)) return;
    previousComment = comment;
    untrack(() => {
      comment = "";
    });
  });

  let previousCode = untrack(() => code);
  $effect.pre(() => {
    if (Object.is(code, previousCode)) return;
    previousCode = code;
    untrack(() => {
      code = "";
    });
  });

  let previousSeat = untrack(() => seat);
  $effect.pre(() => {
    if (Object.is(seat, previousSeat)) return;
    previousSeat = seat;
    untrack(() => {
      seat = "aisle";
    });
  });

  let previousExtras = untrack(() => extras);
  $effect.pre(() => {
    if (Object.is(extras, previousExtras)) return;
    previousExtras = extras;
    untrack(() => {
      if (extras.length !== 1) {
        extras = ["tea"];
      }
    });
  });

  let previousFloor = untrack(() => floor);
  $effect.pre(() => {
    if (Object.is(floor, previousFloor)) return;
    previousFloor = floor;
    untrack(() => {
      if (Number(floor) > 10) {
        floor = 10;
      }
    });
  });

  let previousTag = untrack(() => tag);
  $effect.pre(() => {
    if (Object.is(tag, previousTag)) return;
    previousTag = tag;
    untrack(() => {
      if (tag === "none") {
        tag = "";
      }
    });
  });

  async function refuseVoucher() {
    await Promise.resolve();
    voucher = "";
  }

  const codeField = { value: untrack(() => code) };
  const floorField = { value: untrack(() => floor) };
  const tagField = { value: untrack(() => tag) };
</script>

<section aria-label="Booking" class={className} {style} bind:this={ref} {...attributes}>
  <input type="text" aria-label="Note" bind:value={note}
  /><input type="text" aria-label="Voucher" bind:value={voucher} oninput={refuseVoucher}
  /><textarea aria-label="Comment" bind:value={comment}></textarea
  ><input
    type="text"
    aria-label="Code"
    {...codeField} {@attach modelText(() => code, (value) => (code = value), { lazy: true })}
  /><select aria-label="Seat" bind:value={seat}>
    <option value="aisle">Aisle</option
    ><option value="window">Window</option>
  </select
  ><input type="checkbox" value="tea" aria-label="Tea" bind:group={extras}
  /><input type="checkbox" value="cake" aria-label="Cake" bind:group={extras}
  /><input
    type="number"
    aria-label="Floor"
    {...floorField} {@attach modelText(() => floor, (value) => (floor = value), { number: true })}
  /><input
    type="text"
    aria-label="Tag"
    {...tagField} {@attach modelText(() => tag, (value) => (tag = value), { trim: true })}
  /><output>[{note}] [{voucher}] [{comment}] [{code}] [{seat}] [{extras.join()}]</output>
</section>
