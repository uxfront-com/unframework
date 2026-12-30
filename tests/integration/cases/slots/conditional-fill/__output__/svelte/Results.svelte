<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import Listing from "./Listing.svelte";
  import type { Snippet } from "svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["div"],
    "searching" | "emptyLabel" | "empty" | "children" | "class" | "style" | "ref"
  > & {
    searching: boolean;
    emptyLabel: string;
    empty?: Snippet;
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["div"] | null;
  };

  let {
    searching,
    emptyLabel,
    empty: emptySnippet,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<div class={["results", className]} {style} bind:this={ref} {...attributes}>
  <Listing label="Else">
    {#snippet empty()}
      {#if searching}
        <p>None</p>
      {:else}
        {#if emptySnippet}{@render emptySnippet()}{:else}{emptyLabel}{/if}
      {/if}
    {/snippet}
  </Listing
  ><Listing label="Then">
    {#snippet empty()}
      {#if !searching}
        {#if emptySnippet}{@render emptySnippet()}{:else}{emptyLabel}{/if}
      {:else}
        <p>None</p>
      {/if}
    {/snippet}
  </Listing
  ><Listing label="And">
    {#snippet empty()}
      {#if !searching}
        {#if emptySnippet}{@render emptySnippet()}{:else}{emptyLabel}{/if}
      {/if}
    {/snippet}
  </Listing
  ><Listing label="Element">
    {#snippet empty()}
      {#if searching}
        <p>None</p>
      {:else}
        <em>
          {#if emptySnippet}{@render emptySnippet()}{:else}{emptyLabel}{/if}
        </em>
      {/if}
    {/snippet}
  </Listing
  ><Listing label="Nested">
    {#snippet empty()}
      {#if !searching}
        {#if emptyLabel === ""}
          <p>Blank</p>
        {:else}
          {#if emptySnippet}{@render emptySnippet()}{:else}{emptyLabel}{/if}
        {/if}
      {:else}
        <p>None</p>
      {/if}
    {/snippet}
  </Listing>
</div>
