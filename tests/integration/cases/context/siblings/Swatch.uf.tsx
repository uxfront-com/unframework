import { defineSlots, provide } from "@uxfront/unframework";
import type { Element, InjectionKey } from "@uxfront/unframework";

import { loadShade } from "./api";

export const ShadeKey: InjectionKey<string> = Symbol("uf.shade");

// An async provider, whose await takes as many ticks as its consumer asks for, provides its name
// after it.
export default async function Swatch({ name, ticks }: { name: string; ticks: number }) {
  const slots = defineSlots<{ default?(): Element }>();
  const shade = await loadShade(name, ticks);

  provide(ShadeKey, name);

  return <section aria-label={shade}>{slots.default?.()}</section>;
}
