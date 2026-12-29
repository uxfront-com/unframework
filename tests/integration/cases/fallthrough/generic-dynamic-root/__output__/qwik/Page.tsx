import Names from "./Names";
import Rows from "./Rows";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const ordered = useSignal(true);
  const held = useSignal("");
  const fruits = useSignal<HTMLOListElement | HTMLUListElement>();
  const people = useSignal<HTMLOListElement | HTMLUListElement>();

  const read = $(() => {
    held.value = `${fruits.value?.localName}#${fruits.value?.id}, ${people.value?.localName}#${people.value?.id}`;
  });

  return (
    <section aria-label="Page" class={className} style={style} {...attributes}>
      <Rows
        rows={[{ name: "Apple" }, { name: "Pear" }]}
        ordered={ordered.value}
        id="fruits"
        aria-label="Fruits"
        data-testid="fruits"
        ref={fruits}
        row$={({ row }) => <span>{row.name}</span>}
      />
      <Names
        names={["Ada", "Grace"]}
        ordered={ordered.value}
        id="people"
        aria-label="People"
        data-testid="people"
        ref={people}
      />
      <button type="button" onClick$={() => (ordered.value = !ordered.value)}>
        Toggle
      </button>
      <button type="button" onClick$={read}>
        Read refs
      </button>
      <output aria-label="Refs">{held.value}</output>
    </section>
  );
});
