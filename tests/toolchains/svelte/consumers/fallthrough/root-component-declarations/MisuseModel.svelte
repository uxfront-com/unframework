<script lang="ts">
  import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/svelte/Primary.svelte";

  let value = $state(2);
</script>

<!-- @uf-expect TS2322 Base.model:value -->
<Primary text="One" bind:value />
