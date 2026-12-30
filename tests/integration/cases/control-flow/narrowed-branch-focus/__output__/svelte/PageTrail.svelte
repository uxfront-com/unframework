<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts" module>
  export type Stop = { kind: "gap"; key: string } | { kind: "page"; key: string; page: number };

  export interface PageTrailProps {
    lead: Stop;
    stops: Stop[];
    current: number;
  }
</script>

<script lang="ts">
  import TrailButton from "./TrailButton.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<
    SvelteHTMLElements["nav"],
    "lead" | "stops" | "current" | "children" | "class" | "style" | "ref"
  > &
    PageTrailProps & {
      class?: ClassValue;
      style?: string;
      ref?: HTMLElementTagNameMap["nav"] | null;
    };

  let {
    lead,
    stops,
    current,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();
</script>

<nav class={["page-trail", className]} aria-label="Pages" {style} bind:this={ref} {...attributes}>
  {#if lead.kind === "gap"}
    <span>…</span>
  {:else}
    <TrailButton page={lead.page} active={lead.page === current ? "true" : "false"} />
  {/if}{#if lead.kind === "gap"}
    <span>…</span>
  {:else}
    <button
      type="button"
      class={lead.page === current ? "on" : "off"}
    >{`Go to ${lead.page}`}</button>
  {/if}{#if lead.kind === "gap"}
    <span>…</span>
  {:else}
    <button
      type="button"
    ><b>{lead.page === current ? "here" : "there"}</b>{` at ${lead.page}`}</button>
  {/if}<ul>
    {#each stops as stop (stop.key)}
      <li>
        {#if stop.kind === "gap"}
          <span>…</span>
        {:else}
          <TrailButton page={stop.page} active={stop.page === current ? "true" : "false"} />
        {/if}{#if stop.kind === "gap"}
          <span>…</span>
        {:else}
          <button
            type="button"
            class={stop.page === current ? "on" : "off"}
          >{`Go to ${stop.page}`}</button>
        {/if}{#if stop.kind === "gap"}
          <span>…</span>
        {:else}
          <button
            type="button"
          ><b>{stop.page === current ? "here" : "there"}</b>{` at ${stop.page}`}</button>
        {/if}
      </li>
    {/each}
  </ul>
</nav>
