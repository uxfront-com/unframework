import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

import NameProvider from "./NameProvider.uf.tsx";

export default function BoxedWrapper({ name }: { name: string }) {
  const slots = defineSlots<{ default?(): Element }>();
  return (
    <NameProvider name={name}>
      <div data-part="box">{slots.default?.()}</div>
    </NameProvider>
  );
}
