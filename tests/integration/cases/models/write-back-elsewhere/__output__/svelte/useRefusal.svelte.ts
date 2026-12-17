import { untrack } from "svelte";

export function useRefusal(text: () => string, refuse: (typed: string) => void) {
  let refusals = $state(0);

  const watched = $derived(text());
  let previousWatched = untrack(() => watched);
  $effect.pre(() => {
    if (Object.is(watched, previousWatched)) return;
    previousWatched = watched;
    untrack(() => {
      refusals += 1;
      refuse(text());
    });
  });

  return {
    get refusals() {
      return refusals;
    },
  };
}
