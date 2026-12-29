import Names from "./Names";
import Rows from "./Rows";
import { type ComponentProps, type JSX, createSignal, onCleanup } from "solid-js";

export default function Page(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [ordered, setOrdered] = createSignal(true);
  const [held, setHeld] = createSignal("");
  let fruits: HTMLOListElement | HTMLUListElement | null = null;
  let people: HTMLOListElement | HTMLUListElement | null = null;

  function read() {
    setHeld(`${fruits?.localName}#${fruits?.id}, ${people?.localName}#${people?.id}`);
  }

  return (
    <section aria-label="Page" {...props}>
      <Rows
        rows={[{ name: "Apple" }, { name: "Pear" }]}
        ordered={ordered()}
        id="fruits"
        aria-label="Fruits"
        data-testid="fruits"
        ref={(element) => {
          fruits = element;
          onCleanup(() => {
            fruits = null;
          });
        }}
        row={(slotProps) => <span>{slotProps.row.name}</span>}
      />
      <Names
        names={["Ada", "Grace"]}
        ordered={ordered()}
        id="people"
        aria-label="People"
        data-testid="people"
        ref={(element) => {
          people = element;
          onCleanup(() => {
            people = null;
          });
        }}
      />
      <button type="button" onClick={() => setOrdered(!ordered())}>
        Toggle
      </button>
      <button type="button" onClick={read}>
        Read refs
      </button>
      <output aria-label="Refs">{held()}</output>
    </section>
  );
}
