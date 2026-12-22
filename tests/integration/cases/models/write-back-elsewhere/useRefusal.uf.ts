import { ref, watch } from "@uxfront/unframework";

/** Calls `refuse` with the text each time the text changes, and counts the calls. */
export function useRefusal(text: () => string, refuse: (typed: string) => void) {
  const refusals = ref(0);
  watch(() => text(), () => {
    refusals.value += 1;
    refuse(text());
  });
  return { refusals };
}
