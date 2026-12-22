import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

import NameProvider from "./NameProvider.uf.tsx";

export default function TitledWrapper({ name }: { name: string }) {
  const slots = defineSlots<{ title?(): Element }>();
  return <NameProvider name={name}>{{ title: slots.title }}</NameProvider>;
}
