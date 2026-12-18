<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import BoxedWrapper from "./BoxedWrapper.svelte";
  import ForwardingWrapper from "./ForwardingWrapper.svelte";
  import NameProvider from "./NameProvider.svelte";
  import NameReader from "./NameReader.svelte";
  import NameWrapper from "./NameWrapper.svelte";
  import OuterWrapper from "./OuterWrapper.svelte";
  import TitledWrapper from "./TitledWrapper.svelte";
  import type { ClassValue, SvelteHTMLElements } from "svelte/elements";

  type Props = Omit<SvelteHTMLElements["div"], "children" | "class" | "style" | "ref"> & {
    class?: ClassValue;
    style?: string;
    ref?: HTMLElementTagNameMap["div"] | null;
  };

  let { class: className, style, ref = $bindable(null), ...attributes }: Props = $props();
</script>

<div class={className} {style} bind:this={ref} {...attributes}>
  <NameProvider name="direct">
    <NameReader />
  </NameProvider
  ><NameWrapper name="wrapped">
    <NameReader />
  </NameWrapper
  ><ForwardingWrapper name="forwarded">
    <NameReader />
  </ForwardingWrapper
  ><BoxedWrapper name="boxed">
    <NameReader />
  </BoxedWrapper
  ><TitledWrapper name="titled">
    {#snippet title()}
      <NameReader />
    {/snippet}
  </TitledWrapper
  ><OuterWrapper name="outer">
    <NameReader />
  </OuterWrapper
  ><NameProvider name="shadowed">
    <NameWrapper name="shadowing">
      <NameReader />
    </NameWrapper>
  </NameProvider
  ><NameWrapper name="unread" /><NameReader />
</div>
