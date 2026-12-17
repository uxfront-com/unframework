import { loadShade } from "./api";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  Slot,
  component$,
  createContextId,
  untrack,
  useComputed$,
  useContextProvider,
} from "@qwik.dev/core";

export const ShadeKey = createContextId<string>("uf.shade");

export default component$<
  { name: string; ticks: number } & Omit<
    PropsOf<"section">,
    "name" | "ticks" | "class" | "style"
  > & { class?: ClassList; style?: CSSProperties }
>(({ name, ticks, class: className, style, ...attributes }) => {
  const shadeLoad = useComputed$(() => untrack(() => loadShade(name, ticks)));
  const shade = shadeLoad.value;

  useContextProvider(ShadeKey, name);

  return (
    <section aria-label={shade} class={className} style={style} {...attributes}>
      <Slot />
    </section>
  );
});
