import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

import NameProvider from "./NameProvider.uf.tsx";

export default function NameWrapper({ name }: { name: string }) {
  const slots = defineSlots<{ default?(): Element }>();
  return <NameProvider name={name}>{{ default: () => slots.default?.() }}</NameProvider>;
}
