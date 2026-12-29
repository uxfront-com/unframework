import { runListeners, syncListeners } from "./_unframework/runListeners";
import {
  $,
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
  useSignal,
} from "@qwik.dev/core";

interface Member {
  id: string;
  name: string;
  note: string | null;
}

export interface RosterSlots {
  member$?: QRL<
    (props: { member: Member; note: string | null; index: number; kind: "a" | "b" }) => JSXOutput
  >;
}

export default component$<
  RosterSlots &
    Omit<PropsOf<"form">, "member$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ member$, class: className, style, onSubmit$, ...attributes }) => {
  const members = useSignal<Array<Member>>([
    { id: "x", name: "Xray", note: null },
    { id: "y", name: "Yankee", note: "Away" },
  ]);

  return (
    <form
      class={["roster", className]}
      aria-label="Roster"
      preventdefault:submit
      onSubmit$={[
        ...syncListeners(onSubmit$),
        $((event, element) => {
          members.value = members.value.map((member) =>
            member.id === "x" ? { id: "x", name: "Xenon", note: "Back" } : member,
          );
          runListeners(onSubmit$, event, element);
        }),
      ]}
      style={style}
      {...attributes}
    >
      <ul aria-label="Members">
        {members.value.map((member, index) => (
          <li key={member.id}>
            {member$?.({ member, note: member.note, index, kind: member.note ? "a" : "b" })}
          </li>
        ))}
      </ul>
      <button type="submit">Update member</button>
    </form>
  );
});
