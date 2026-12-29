import Roster from "./Roster";
import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Show, omit } from "solid-js";

export default function Page(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const others = omit(props, "class");

  const [last, setLast] = createState("none");

  function pick(name: string) {
    setLast(name);
  }

  return (
    <section class={props.class ? `page ${props.class}` : "page"} aria-label="Page" {...others}>
      <Roster
        member={(slotProps) => (
          <span
            data-name={`member-${slotProps.member.id}`}
            data-kind={slotProps.kind}
            title={slotProps.member.name}
          >
            {slotProps.index + 1}. {slotProps.member.name}{" "}
            <Show when={slotProps.note} fallback={<i>No note</i>}>
              {(note_1) => <em>{note_1().toUpperCase()}</em>}
            </Show>
            <input type="text" aria-label={`Reply to ${slotProps.member.id}`} />
            <button type="button" onClick={() => pick(slotProps.member.name)}>
              Pick {slotProps.member.id}
            </button>
          </span>
        )}
      />
      <output>{last()}</output>
    </section>
  );
}
