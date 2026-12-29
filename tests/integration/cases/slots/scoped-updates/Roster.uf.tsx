import { defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

interface Member {
  id: string;
  name: string;
  note: string | null;
}

// A child that renders its scoped `member` slot once per member of its own state, keyed by id,
// and gives one row new props when its form is submitted, without a render of its parent.
export default function Roster() {
  const slots = defineSlots<{
    member?(props: { member: Member; note: string | null; index: number; kind: "a" | "b" }): Element;
  }>();
  const members = ref<Array<Member>>([
    { id: "x", name: "Xray", note: null },
    { id: "y", name: "Yankee", note: "Away" },
  ]);

  function update(event: SubmitEvent) {
    event.preventDefault();
    members.value = members.value.map((member) =>
      member.id === "x" ? { id: "x", name: "Xenon", note: "Back" } : member,
    );
  }

  return (
    <form class="roster" aria-label="Roster" onSubmit={update}>
      <ul aria-label="Members">
        {members.value.map((member, index) => (
          <li key={member.id}>
            {slots.member?.({ member, note: member.note, index, kind: member.note ? "a" : "b" })}
          </li>
        ))}
      </ul>
      <button type="submit">Update member</button>
    </form>
  );
}
