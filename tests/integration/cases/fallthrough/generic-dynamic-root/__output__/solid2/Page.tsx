import Names from "./Names";
import Rows from "./Rows";
import { clearedRef } from "./_unframework/clearedRef";
import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";

export default function Page(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [ordered, setOrdered] = createState(true);
  const [held, setHeld] = createState("");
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
        ref={clearedRef(
          (element) => {
            fruits = element;
          },
          () => {
            fruits = null;
          },
        )}
        row={(slotProps) => <span>{slotProps.row.name}</span>}
      />
      <Names
        names={["Ada", "Grace"]}
        ordered={ordered()}
        id="people"
        aria-label="People"
        data-testid="people"
        ref={clearedRef(
          (element) => {
            people = element;
          },
          () => {
            people = null;
          },
        )}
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
