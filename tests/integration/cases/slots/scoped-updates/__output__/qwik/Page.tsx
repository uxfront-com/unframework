import Roster from "./Roster";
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
  const last = useSignal("none");

  const pick = $((name: string) => {
    last.value = name;
  });

  return (
    <section class={["page", className]} aria-label="Page" style={style} {...attributes}>
      <Roster
        member$={({ member, note, index, kind }) => (
          <span data-name={`member-${member.id}`} data-kind={kind} title={member.name}>
            {index + 1}. {member.name} <>{note ? <em>{note.toUpperCase()}</em> : <i>No note</i>}</>
            <input type="text" aria-label={`Reply to ${member.id}`} />
            <button type="button" onClick$={() => pick(member.name)}>
              Pick {member.id}
            </button>
          </span>
        )}
      />
      <output>{last.value}</output>
    </section>
  );
});
