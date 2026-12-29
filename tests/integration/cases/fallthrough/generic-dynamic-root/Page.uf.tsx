import { ref, useTemplateRef } from "@uxfront/unframework";

import Names from "./Names.uf.tsx";
import Rows from "./Rows.uf.tsx";

export default function Page() {
  const ordered = ref(true);
  const held = ref("");
  const fruits = useTemplateRef<HTMLOListElement | HTMLUListElement>();
  const people = useTemplateRef<HTMLOListElement | HTMLUListElement>();

  function read() {
    held.value = `${fruits.value?.localName}#${fruits.value?.id}, ${people.value?.localName}#${people.value?.id}`;
  }

  return (
    <section aria-label="Page">
      <Rows
        rows={[{ name: "Apple" }, { name: "Pear" }]}
        ordered={ordered.value}
        id="fruits"
        aria-label="Fruits"
        data-testid="fruits"
        ref={fruits}
      >
        {{ row: ({ row }) => <span>{row.name}</span> }}
      </Rows>
      <Names
        names={["Ada", "Grace"]}
        ordered={ordered.value}
        id="people"
        aria-label="People"
        data-testid="people"
        ref={people}
      />
      <button type="button" onClick={() => (ordered.value = !ordered.value)}>
        Toggle
      </button>
      <button type="button" onClick={read}>
        Read refs
      </button>
      <output aria-label="Refs">{held.value}</output>
    </section>
  );
}
