<script lang="ts">
  import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/svelte/Accent.svelte";

  function track(count: string): void {
    void count;
  }
</script>

<!-- @uf-expect TS2322 Base.event:click -->
<Accent text="Four" onclick={track} />
