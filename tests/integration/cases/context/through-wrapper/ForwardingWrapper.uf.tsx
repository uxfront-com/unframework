import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

import NameProvider from "./NameProvider.uf.tsx";

export default function ForwardingWrapper({ name }: { name: string }) {
  const slots = defineSlots<{ default?(): Element }>();
  return (
    <section data-part="forwarding">
      <NameProvider name={name}>{slots.default?.()}</NameProvider>
    </section>
  );
}
