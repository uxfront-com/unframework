<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Field from "./Field.svelte";
  import type { ClassValue, HTMLFormAttributes } from "svelte/elements";

  type Props = Omit<HTMLFormAttributes, "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["form"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let secret = $state("");
  let type = $state<"password" | "text">("password");

  function keepFocus(event: MouseEvent) {
    event.preventDefault();
  }

  function toggle() {
    type = type === "password" ? "text" : "password";
  }
</script>

<form aria-label="Sign in" class={className} {style} bind:this={ref} {...attributes}>
  <Field label="Password" {type} bind:value={secret}
  /><button
    type="button"
    onmousedown={keepFocus}
    onclick={toggle}
  >{type === "password" ? "Show password" : "Hide password"}</button
  ><output>{secret}</output>
</form>
