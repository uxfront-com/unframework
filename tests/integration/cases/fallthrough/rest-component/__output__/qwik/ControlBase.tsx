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

export interface ControlBaseModels {
  checked?: boolean;
  onCheckedChange$?: QRL<(checked: boolean) => void>;
}

export default component$<
  ControlBaseModels &
    Omit<PropsOf<"input">, "checked" | "onCheckedChange$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(
  ({
    checked: checkedProp,
    onCheckedChange$,
    class: className,
    style,
    onChange$,
    onKeyDown$,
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

    const toggleOnEnter = $(async (event: KeyboardEvent) => {
      if (event.key === "Enter") await setChecked(!checked.value);
    });

    const currentChecked = checked.value;

    return (
      <input
        type="checkbox"
        role="switch"
        checked={currentChecked}
        onChange$={[$((_, element) => setChecked(element.checked)), onChange$]}
        onKeyDown$={[toggleOnEnter, onKeyDown$]}
        class={className}
        style={style}
        {...attributes}
      />
    );
  },
);
