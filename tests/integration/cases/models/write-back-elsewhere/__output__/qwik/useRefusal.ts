import { type QRL, type ReadonlySignal, useSignal, useTask$ } from "@qwik.dev/core";

export function useRefusal(text: ReadonlySignal<string>, refuse: QRL<(typed: string) => void>) {
  const refusals = useSignal(0);

  const previousText = useSignal(() => text.value);
  useTask$(
    ({ track }) => {
      const value = track(() => text.value);
      if (Object.is(value, previousText.value)) return;
      previousText.value = value;
      refusals.value += 1;
      void refuse(text.value);
    },
    { deferUpdates: false },
  );

  return { refusals };
}
