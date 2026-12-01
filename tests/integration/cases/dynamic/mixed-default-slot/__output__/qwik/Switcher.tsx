import Plain from "./Plain";
import Rows from "./Rows";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const wide = useSignal(false);

  const Tag = wide.value ? Rows : Plain;

  return (
    <section aria-label="Switcher" class={className} style={style} {...attributes}>
      <>
        {Tag === Rows ? (
          <Rows items={["one", "two"]} default$={() => <em>fill</em>} />
        ) : (
          <Plain items={["one", "two"]}>
            <em>fill</em>
          </Plain>
        )}
      </>
      <button type="button" onClick$={() => (wide.value = !wide.value)}>
        Switch
      </button>
    </section>
  );
});
