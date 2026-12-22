<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import LazyRoot from "./LazyRoot.svelte";
  import MaxRoot from "./MaxRoot.svelte";
  import MinRoot from "./MinRoot.svelte";
  import SpreadRoot from "./SpreadRoot.svelte";
  import StepRoot from "./StepRoot.svelte";
  import { modelText } from "./_unframework/modelText.svelte";
  import { untrack } from "svelte";
  import type { ClassValue, HTMLFormAttributes } from "svelte/elements";

  type Props = Omit<HTMLFormAttributes, "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["form"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let top = $state(200);
  let low = $state(-50);
  let fine = $state(0.5);
  let bounds = $state.raw<{ max: number }>({ max: 200 });
  let level = $state(150);
  let cold = $state(-20);
  let half = $state(2.5);

  const levelField = { value: untrack(() => level) };
  const levelField_1 = { value: untrack(() => level) };
  const levelField_2 = { value: untrack(() => level) };
  const levelField_3 = { value: untrack(() => level) };
  const coldField = { value: untrack(() => cold) };
  const coldField_1 = { value: untrack(() => cold) };
  const halfField = { value: untrack(() => half) };
  const halfField_1 = { value: untrack(() => half) };
  const levelField_4 = { value: untrack(() => level) };
</script>

<form aria-label="Mixer" class={className} {style} bind:this={ref} {...attributes}>
  <input
    type="range"
    aria-label="Max after"
    {...levelField} {@attach modelText(() => level, (value) => (level = value), { number: true })}
    max={top}
  /><input
    type="range"
    aria-label="Max before"
    max={top}
    {...levelField_1} {@attach modelText(() => level, (value) => (level = value), { number: true })}
  /><input
    type="range"
    aria-label="Lazy after"
    {...levelField_2} {@attach modelText(() => level, (value) => (level = value), { lazy: true, number: true })}
    max={top}
  /><input
    type="range"
    aria-label="Lazy before"
    max={top}
    {...levelField_3} {@attach modelText(() => level, (value) => (level = value), { lazy: true, number: true })}
  /><input
    type="range"
    aria-label="Min after"
    {...coldField} {@attach modelText(() => cold, (value) => (cold = value), { number: true })}
    min={low}
  /><input
    type="range"
    aria-label="Min before"
    min={low}
    {...coldField_1} {@attach modelText(() => cold, (value) => (cold = value), { number: true })}
  /><input
    type="range"
    aria-label="Step after"
    {...halfField} {@attach modelText(() => half, (value) => (half = value), { number: true })}
    step={fine}
  /><input
    type="range"
    aria-label="Step before"
    step={fine}
    {...halfField_1} {@attach modelText(() => half, (value) => (half = value), { number: true })}
  /><input
    type="range"
    aria-label="Spread after"
    {...levelField_4} {@attach modelText(() => level, (value) => (level = value), { number: true })}
    max={bounds.max}
  /><MaxRoot /><LazyRoot /><MinRoot /><StepRoot /><SpreadRoot
  /><output>{level} {cold} {half}</output>
</form>
