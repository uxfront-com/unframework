<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import PageButton from "./PageButton.svelte";
  import PageLink from "./PageLink.svelte";
  import QuietLink from "./QuietLink.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  const pageHref = (href: string, page: string): string => href.replace("{page}", page);

  type Props = Omit<
    SvelteHTMLElements["nav"],
    "href" | "quiet" | "rows" | "children" | "class" | "style" | "ref"
  > & {
    href?: string;
    quiet: boolean;
    rows: string[];
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["nav"] | null;
  };

  let {
    href,
    quiet,
    rows,
    class: className,
    style,
    ref = $bindable(null),
    ...attributes
  }: Props = $props();

  let copied = $state("");

  function copy(value: string) {
    copied = value;
  }

  const Component = $derived(quiet ? QuietLink : PageLink);
  const Component_1 = $derived(quiet ? QuietLink : PageLink);
  const Component_2 = $derived(quiet ? QuietLink : PageLink);
  const Component_3 = $derived(quiet ? QuietLink : PageLink);
  const Component_4 = $derived(quiet ? QuietLink : PageLink);
  const Component_5 = $derived(quiet ? QuietLink : PageLink);
  const Component_6 = $derived(quiet ? QuietLink : PageLink);
  const Component_7 = $derived(quiet ? QuietLink : PageLink);
  const Component_8 = $derived(quiet ? QuietLink : PageLink);
</script>

<nav aria-label="Pages" class={className} {style} bind:this={ref} {...attributes}>
  <output>{copied}</output
  >{#if href !== undefined}
    <PageButton label="copy" onpick={() => copy(href)} />
  {/if}{#if href !== undefined}
    <PageButton label="first">
      <small>{pageHref(href, "1")}</small>
    </PageButton>
  {/if}{#if href !== undefined}
    <Component label="last" href="#last">
      <small>{pageHref(href, "9")}</small>
    </Component>
  {/if}{#if href !== undefined}
    <svelte:element this={quiet ? "em" : "strong"}>{pageHref(href, "tag")}</svelte:element>
  {/if}{#if href === undefined}
    <PageButton label="a" />
  {:else}
    <PageLink label="a" href={pageHref(href, "a")} />
  {/if}{#if href !== undefined}
    <PageLink label="b" href={pageHref(href, "b")} />
  {:else}
    <PageButton label="b" />
  {/if}{#if href === undefined}
    <PageButton label="c" />
  {:else}
    <span>
      <PageLink label="c" href={pageHref(href, "c")} />
    </span>
  {/if}{#if href !== undefined}
    <span>
      <PageLink label="d" href={pageHref(href, "d")} />
    </span>
  {:else}
    <PageButton label="d" />
  {/if}{#if href === undefined}
    <PageButton label="e" />
  {:else}
    <Component_1 label="e" href={pageHref(href, "e")} />
  {/if}{#if href !== undefined}
    <Component_2 label="f" href={pageHref(href, "f")} />
  {:else}
    <PageButton label="f" />
  {/if}{#if href === undefined}
    <PageButton label="g" />
  {:else}
    <span>
      <Component_3 label="g" href={pageHref(href, "g")} />
    </span>
  {/if}{#if href !== undefined}
    <span>
      <Component_4 label="h" href={pageHref(href, "h")} />
    </span>
  {:else}
    <PageButton label="h" />
  {/if}<ul>
    {#each rows as row (row)}
      <li>
        {#if href === undefined}
          <PageButton label={`${row}a`} />
        {:else}
          <PageLink label={`${row}a`} href={pageHref(href, `${row}a`)} />
        {/if}{#if href !== undefined}
          <PageLink label={`${row}b`} href={pageHref(href, `${row}b`)} />
        {:else}
          <PageButton label={`${row}b`} />
        {/if}{#if href === undefined}
          <PageButton label={`${row}c`} />
        {:else}
          <span>
            <PageLink label={`${row}c`} href={pageHref(href, `${row}c`)} />
          </span>
        {/if}{#if href !== undefined}
          <span>
            <PageLink label={`${row}d`} href={pageHref(href, `${row}d`)} />
          </span>
        {:else}
          <PageButton label={`${row}d`} />
        {/if}{#if href === undefined}
          <PageButton label={`${row}e`} />
        {:else}
          <Component_5 label={`${row}e`} href={pageHref(href, `${row}e`)} />
        {/if}{#if href !== undefined}
          <Component_6 label={`${row}f`} href={pageHref(href, `${row}f`)} />
        {:else}
          <PageButton label={`${row}f`} />
        {/if}{#if href === undefined}
          <PageButton label={`${row}g`} />
        {:else}
          <span>
            <Component_7 label={`${row}g`} href={pageHref(href, `${row}g`)} />
          </span>
        {/if}{#if href !== undefined}
          <span>
            <Component_8 label={`${row}h`} href={pageHref(href, `${row}h`)} />
          </span>
        {:else}
          <PageButton label={`${row}h`} />
        {/if}
      </li>
    {/each}
  </ul>
</nav>
