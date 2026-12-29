import { cx } from "./_unframework/cx";
import {
  type ComponentPropsWithRef,
  type ReactNode,
  type SubmitEvent,
  useRef,
  useState,
} from "react";

interface Member {
  id: string;
  name: string;
  note: string | null;
}

export interface RosterSlots {
  renderMember?: (props: {
    member: Member;
    note: string | null;
    index: number;
    kind: "a" | "b";
  }) => ReactNode;
}

export type RosterAttributes = Omit<ComponentPropsWithRef<"form">, "renderMember" | "children">;

export default function Roster({
  renderMember,
  className,
  style,
  onSubmit,
  ...attributes
}: RosterSlots & RosterAttributes) {
  const [members, setMembers] = useState<Array<Member>>([
    { id: "x", name: "Xray", note: null },
    { id: "y", name: "Yankee", note: "Away" },
  ]);
  const membersRef = useRef(members);

  function update(event: SubmitEvent) {
    event.preventDefault();
    membersRef.current = membersRef.current.map((member) =>
      member.id === "x" ? { id: "x", name: "Xenon", note: "Back" } : member,
    );
    setMembers(membersRef.current);
  }

  return (
    <form
      className={cx("roster", className)}
      aria-label="Roster"
      onSubmit={(event) => {
        update(event);
        onSubmit?.(event);
      }}
      style={style}
      {...attributes}
    >
      <ul aria-label="Members">
        {members.map((member, index) => (
          <li key={member.id}>
            {renderMember?.({ member, note: member.note, index, kind: member.note ? "a" : "b" })}
          </li>
        ))}
      </ul>
      <button type="submit">Update member</button>
    </form>
  );
}
