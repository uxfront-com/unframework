<script lang="ts">
  import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/svelte/Accent.svelte";
  import Wrap from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/svelte/Wrap.svelte";
</script>

<!-- @uf-expect TS2322 Base.prop:tone -->
<Accent text="Four" tone="quiet" />

<!-- @uf-expect TS2322 Base.prop:tone -->
<Wrap text="Six" tone="quiet" />
