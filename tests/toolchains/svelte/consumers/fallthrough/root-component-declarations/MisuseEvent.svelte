<script lang="ts">
  import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/svelte/Primary.svelte";

  function track(count: string): void {
    void count;
  }
</script>

<!-- @uf-expect TS2322 Base.event:click -->
<Primary text="One" onclick={track} />
