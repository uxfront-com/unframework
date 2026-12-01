<script lang="ts">
  import Launch from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/svelte/Launch.svelte";
  import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/svelte/Primary.svelte";

  let value = $state("ready");
  let got = $state(0);
</script>

<Primary text="One" tone="loud" bind:value onclick={(count) => (got = count)} />
<Launch text="Two" tone="soft" onclick={(count) => (got = count + 1)} />
<p>{got}</p>
