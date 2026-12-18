import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  type Signal,
  Slot,
  component$,
  createContextId,
  useComputed$,
  useContextProvider,
} from "@qwik.dev/core";

export interface NameProviderSlots {
  title$?: QRL<() => JSXOutput>;
}

export const NameKey = createContextId<Signal<string>>("uf.through-wrapper.name");

export default component$<
  { name: string } & NameProviderSlots &
    Omit<PropsOf<"div">, "name" | "title$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ name, title$, class: className, style, ...attributes }) => {
  const value = useComputed$(() => name);

  useContextProvider(NameKey, value);

  return (
    <div data-part="provider" class={className} style={style} {...attributes}>
      {title$?.()}
      <Slot />
    </div>
  );
});
