<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Roster from "./Roster.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["section"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["section"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();

  let last = $state("none");

  function pick(name: string) {
    last = name;
  }
</script>

<section class={["page", className]} aria-label="Page" {style} bind:this={ref} {...attributes}>
  <Roster>
    {#snippet member({ member, note, index, kind })}
      <span
        data-name={`member-${member.id}`}
        data-kind={kind}
        title={member.name}
      >{index + 1}. {member.name} {#if note}<em>{note.toUpperCase()}</em>{:else}<i>No note</i>{/if}<input
        type="text"
        aria-label={`Reply to ${member.id}`}
      /><button type="button" onclick={() => pick(member.name)}>Pick {member.id}</button></span>
    {/snippet}
  </Roster
  ><output>{last}</output>
</section>
