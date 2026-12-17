import { ref, watch } from "vue";

export function useRefusal(text: () => string, refuse: (typed: string) => void) {
  const refusals = ref(0);

  watch(
    () => text(),
    () => {
      refusals.value += 1;
      refuse(text());
    },
  );

  return { refusals };
}
