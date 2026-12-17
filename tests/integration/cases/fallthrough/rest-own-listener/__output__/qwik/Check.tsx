import CheckInput from "./CheckInput";
import { runListeners, syncListeners } from "./_unframework/runListeners";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  component$,
  useComputed$,
  useSignal,
} from "@qwik.dev/core";

export interface CheckEvents {
  onToggled$?: QRL<() => void>;
}

export interface CheckModels {
  checked?: boolean;
  onCheckedChange$?: QRL<(checked: boolean) => void>;
}

export default component$<
  { label: string } & CheckEvents &
    CheckModels &
    Omit<
      PropsOf<typeof CheckInput>,
      "label" | "onToggled$" | "checked" | "onCheckedChange$" | "class" | "style"
    > & { class?: ClassList; style?: CSSProperties }
>(
  ({
    label,
    onToggled$,
    checked: checkedProp,
    onCheckedChange$,
    class: className,
    style,
    onChange$,
    ...attributes
  }) => {
    const checkedLocal = useSignal<boolean>(false);
    const checked = useComputed$(() =>
      checkedProp === undefined ? checkedLocal.value : checkedProp,
    );

    const setChecked = $(async (next: boolean) => {
      if (checkedProp === undefined) checkedLocal.value = next;
      await onCheckedChange$?.(next);
    });

    return (
      <label class={["check", className]} {...scopeAttributes(attributes)} style={style}>
        <CheckInput
          checked={checked.value}
          onCheckedChange$={setChecked}
          title="Check's own"
          onChange$={[
            ...syncListeners(onChange$),
            $((event, element) => {
              onToggled$?.();
              runListeners(onChange$, event, element);
            }),
          ]}
          {...restAttributes(attributes)}
        />
        <span>{label}</span>
      </label>
    );
  },
);

/** What the consumer passes, but the scope attributes its root keeps. */
function restAttributes(
  attributes: Partial<PropsOf<typeof CheckInput>>,
): Partial<PropsOf<typeof CheckInput>> {
  return Object.fromEntries(
    Object.entries(attributes).filter(([key]) => !key.startsWith("data-uf-")),
  );
}
