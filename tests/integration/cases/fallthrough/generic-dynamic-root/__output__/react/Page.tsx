import Names from "./Names";
import Rows from "./Rows";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type PageAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Page({ className, style, ...attributes }: PageAttributes) {
  const [ordered, setOrdered] = useState(true);
  const orderedRef = useRef(ordered);
  const [held, setHeld] = useState("");
  const heldRef = useRef(held);
  const fruits = useRef<HTMLOListElement | HTMLUListElement>(null);
  const people = useRef<HTMLOListElement | HTMLUListElement>(null);

  function read() {
    heldRef.current = `${fruits.current?.localName}#${fruits.current?.id}, ${people.current?.localName}#${people.current?.id}`;
    setHeld(heldRef.current);
  }

  return (
    <section aria-label="Page" className={className} style={style} {...attributes}>
      <Rows
        rows={[{ name: "Apple" }, { name: "Pear" }]}
        ordered={ordered}
        ref={fruits}
        id="fruits"
        aria-label="Fruits"
        data-testid="fruits"
        renderRow={({ row }) => <span>{row.name}</span>}
      />
      <Names
        names={["Ada", "Grace"]}
        ordered={ordered}
        ref={people}
        id="people"
        aria-label="People"
        data-testid="people"
      />
      <button
        type="button"
        onClick={() => {
          orderedRef.current = !orderedRef.current;
          setOrdered(orderedRef.current);
        }}
      >
        Toggle
      </button>
      <button type="button" onClick={read}>
        Read refs
      </button>
      <output aria-label="Refs">{held}</output>
    </section>
  );
}
