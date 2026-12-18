import NameProvider from "./NameProvider";
import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface ForwardingWrapperSlots {
  default$?: QRL<() => JSXOutput>;
}

export default component$<
  { name: string } & ForwardingWrapperSlots &
    Omit<PropsOf<"section">, "name" | "default$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ name, default$, class: className, style, ...attributes }) => {
  return (
    <section data-part="forwarding" class={className} style={style} {...attributes}>
      {default$ ? (
        <NameProvider name={name}>{default$?.()}</NameProvider>
      ) : (
        <NameProvider name={name} />
      )}
    </section>
  );
});
