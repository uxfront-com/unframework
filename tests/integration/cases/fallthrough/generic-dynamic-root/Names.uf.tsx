import Rows from "./Rows.uf.tsx";

// Not generic, over a chain of generic root components.
export default function Names({ names, ordered }: { names: string[]; ordered?: boolean }) {
  return (
    <Rows rows={names} ordered={ordered} class="names">
      {{ row: ({ row }) => <span>{row}</span> }}
    </Rows>
  );
}
