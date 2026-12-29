import { KeyedFor } from "./_unframework/KeyedFor";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface Person {
  id: string;
  name: string;
}

export interface TableSlots {
  row?: (props: { name: string; "data-id": string; index: number }) => JSX.Element;
}

export default function Table(
  props: { people: Person[] } & TableSlots &
    Omit<ComponentProps<"ol">, "people" | "row" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "people", "row");

  return (
    <ol aria-label="People" {...others}>
      <KeyedFor each={props.people} by={(person) => person.id}>
        {(person) => (
          <li>
            {props.row?.({
              get name() {
                return person.value.name;
              },
              get "data-id"() {
                return person.value.id;
              },
              get index() {
                return person.index;
              },
            })}
          </li>
        )}
      </KeyedFor>
    </ol>
  );
}
