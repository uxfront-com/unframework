import { computed, effect, signal, untracked } from "@angular/core";

export function useRefusal(text: () => string, refuse: (typed: string) => void) {
  const refusals = signal(0);

  const currentValue = computed(() => text());
  let watching = false;
  effect(() => {
    currentValue();
    if (!watching) {
      watching = true;
      return;
    }
    untracked(() => {
      refusals.set(refusals() + 1);
      refuse(text());
    });
  });

  return { refusals: refusals.asReadonly() };
}
