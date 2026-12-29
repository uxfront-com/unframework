import { ref } from "@uxfront/unframework";

import Roster from "./Roster.uf.tsx";

// A scoped fill that holds a text field and reads its props in its text, in an attribute and in
// a condition's branch: new props for one row keep its elements, and show in all three.
export default function Page() {
  const last = ref("none");
  function pick(name: string) {
    last.value = name;
  }
  return (
    <section class="page" aria-label="Page">
      <Roster>
        {{
          member: ({ member, note, index, kind }) => (
            <span data-name={`member-${member.id}`} data-kind={kind} title={member.name}>
              {index + 1}. {member.name} {note ? <em>{note.toUpperCase()}</em> : <i>No note</i>}
              <input type="text" aria-label={`Reply to ${member.id}`} />
              <button type="button" onClick={() => pick(member.name)}>
                Pick {member.id}
              </button>
            </span>
          ),
        }}
      </Roster>
      <output>{last.value}</output>
    </section>
  );
}
