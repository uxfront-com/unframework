import { inject, ref } from "@uxfront/unframework";

import { NameKey } from "./NameProvider.uf.tsx";

export default function NameReader() {
  const none = ref("none");
  const name = inject(NameKey, none);
  return <span data-part="consumer">{name.value}</span>;
}
