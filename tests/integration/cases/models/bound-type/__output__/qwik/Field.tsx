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

export type FieldType = "text" | "email" | "password" | "search" | "tel" | "url";

export interface FieldModels {
  value?: string;
  onValueChange$?: QRL<(value: string) => void>;
}

export default component$<
  { label: string; type: FieldType } & FieldModels &
    Omit<PropsOf<"label">, "label" | "type" | "value" | "onValueChange$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, type, value: valueProp, onValueChange$, class: className, style, ...attributes }) => {
  const valueLocal = useSignal<string>("");
  const value = useComputed$(() => (valueProp === undefined ? valueLocal.value : valueProp));

  const setValue = $(async (next: string) => {
    if (valueProp === undefined) valueLocal.value = next;
    await onValueChange$?.(next);
  });

  const currentValue = value.value;

  return (
    <label class={className} style={style} {...attributes}>
      {label}{" "}
      <input type={type} value={currentValue} onInput$={(_, element) => setValue(element.value)} />
    </label>
  );
});
