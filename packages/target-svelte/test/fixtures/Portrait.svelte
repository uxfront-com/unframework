<svelte:options runes />

<!-- Each prop may be absent, and is read in one place: an attribute, a derived value and a
	branch's condition. -->
<script lang="ts">
  let { src, size, online }: { src?: string; size?: number; online?: boolean } = $props();
  const width = $derived(size === undefined ? "auto" : `${size}px`);
</script>

<img alt="" data-src={src} /><output>{width}</output>{#if online}<strong>Online</strong>{/if}
