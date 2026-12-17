import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  component$,
  useSignal,
} from "@qwik.dev/core";

export interface ReminderEvents {
  onHeard$?: QRL<(line: string) => void>;
}

export default component$<
  ReminderEvents &
    Omit<PropsOf<"input">, "onHeard$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ onHeard$, class: className, style, onChange$, ...attributes }) => {
  const reminded = useSignal(false);

  const currentReminded = reminded.value;

  return (
    <input
      type="checkbox"
      aria-label="Remind me"
      checked={currentReminded}
      onChange$={[
        $((_, element) => (reminded.value = element.checked)),
        $(async () => {
          onHeard$?.(`remind ${reminded.value}`);
          await Promise.resolve();
        }),
        onChange$,
      ]}
      class={className}
      style={style}
      {...attributes}
    />
  );
});
