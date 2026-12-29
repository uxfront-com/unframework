import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

import RowsBase from "./RowsBase.uf.tsx";

// Generic too, and its root is the generic component: what falls through passes on to it.
export default function Rows<Row>({ rows, ordered }: { rows: Row[]; ordered?: boolean }) {
  const slots = defineSlots<{ row?(props: { row: Row }): Element }>();
  return (
    <RowsBase rows={rows} ordered={ordered} class="rows">
      {{ row: ({ row }) => slots.row?.({ row }) }}
    </RowsBase>
  );
}
