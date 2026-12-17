<svelte:options runes={true} preserveWhitespace={false} />

<script lang="ts">
  import { scopeAttributes } from "./_unframework/scopeAttributes";

  let { show, ...attributes }: { show: boolean } = $props();
</script>

{#if show}
  <p {...scopeAttributes(attributes)}>Child on</p>
{/if}
