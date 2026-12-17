import { runListeners, syncListeners } from "./_unframework/runListeners";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  component$,
  useSignal,
} from "@qwik.dev/core";

export interface PledgeEvents {
  onHeard$?: QRL<(line: string) => void>;
}

export default component$<
  PledgeEvents &
    Omit<PropsOf<"input">, "onHeard$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ onHeard$, class: className, style, onChange$, ...attributes }) => {
  const pledged = useSignal(false);

  const currentPledged = pledged.value;

  return (
    <input
      type="checkbox"
      aria-label="Pledge"
      checked={currentPledged}
      onChange$={[
        ...syncListeners(onChange$),
        $((event, element) => {
          pledged.value = element.checked;
          onHeard$?.(`own ${pledged.value}`);
          runListeners(onChange$, event, element);
        }),
      ]}
      class={className}
      style={style}
      {...attributes}
    />
  );
});
