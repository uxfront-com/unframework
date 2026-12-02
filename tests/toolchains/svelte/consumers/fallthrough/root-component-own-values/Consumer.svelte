<script lang="ts">
  import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/svelte/Accent.svelte";
  import Wrap from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/svelte/Wrap.svelte";

  let log = $state("");
</script>

<Accent
  text="Four"
  tone={undefined}
  onpressed={() => (log = "pressed")}
  onclick={(count) => (log = String(count))}
/>
<Accent text="Five" />
<Wrap text="Six" tone="soft" />
<p>{log}</p>
