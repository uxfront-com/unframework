import { KeyedFor } from "./_unframework/KeyedFor";
import { type ComponentProps, type JSX, createSignal, splitProps } from "solid-js";

interface Member {
  id: string;
  name: string;
  note: string | null;
}

export interface RosterSlots {
  member?: (props: {
    member: Member;
    note: string | null;
    index: number;
    kind: "a" | "b";
  }) => JSX.Element;
}

export default function Roster(
  props: RosterSlots &
    Omit<ComponentProps<"form">, "member" | "style" | "onSubmit"> & {
      style?: JSX.CSSProperties;
      onSubmit?: Extract<ComponentProps<"form">["onSubmit"], (event: never) => void>;
    },
) {
  const [, others] = splitProps(props, ["member", "class", "onSubmit"]);

  const [members, setMembers] = createSignal<Array<Member>>([
    { id: "x", name: "Xray", note: null },
    { id: "y", name: "Yankee", note: "Away" },
  ]);

  function update(event: SubmitEvent) {
    event.preventDefault();
    setMembers(
      members().map((member) =>
        member.id === "x" ? { id: "x", name: "Xenon", note: "Back" } : member,
      ),
    );
  }

  return (
    <form
      class={props.class ? `roster ${props.class}` : "roster"}
      aria-label="Roster"
      onSubmit={(event) => {
        update(event);
        props.onSubmit?.(event);
      }}
      {...others}
    >
      <ul aria-label="Members">
        <KeyedFor each={members()} by={(member) => member.id}>
          {(member) => (
            <li>
              {props.member?.({
                get member() {
                  return member.value;
                },
                get note() {
                  return member.value.note;
                },
                get index() {
                  return member.index;
                },
                get kind(): "a" | "b" {
                  return member.value.note ? "a" : "b";
                },
              })}
            </li>
          )}
        </KeyedFor>
      </ul>
      <button type="submit">Update member</button>
    </form>
  );
}
