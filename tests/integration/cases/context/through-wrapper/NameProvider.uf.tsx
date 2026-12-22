import { computed, defineSlots, provide } from "@uxfront/unframework";
import type { Element, InjectionKey, Ref } from "@uxfront/unframework";

export const NameKey: InjectionKey<Ref<string>> = Symbol("uf.through-wrapper.name");

export default function NameProvider({ name }: { name: string }) {
  const slots = defineSlots<{ default?(): Element; title?(): Element }>();
  const value = computed(() => name);
  provide(NameKey, value);
  return (
    <div data-part="provider">
      {slots.title?.()}
      {slots.default?.()}
    </div>
  );
}
