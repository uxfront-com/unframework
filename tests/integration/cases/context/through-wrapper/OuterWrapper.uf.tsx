import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

import NameWrapper from "./NameWrapper.uf.tsx";

export default function OuterWrapper({ name }: { name: string }) {
  const slots = defineSlots<{ default?(): Element }>();
  return (
    <NameWrapper name={name}>
      <div data-part="outer">{slots.default?.()}</div>
    </NameWrapper>
  );
}
