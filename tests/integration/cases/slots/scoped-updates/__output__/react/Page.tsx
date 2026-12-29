import Roster from "./Roster";
import { cx } from "./_unframework/cx";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type PageAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Page({ className, style, ...attributes }: PageAttributes) {
  const [last, setLast] = useState("none");
  const lastRef = useRef(last);

  function pick(name: string) {
    lastRef.current = name;
    setLast(lastRef.current);
  }

  return (
    <section className={cx("page", className)} aria-label="Page" style={style} {...attributes}>
      <Roster
        renderMember={({ member, note, index, kind }) => (
          <span data-name={`member-${member.id}`} data-kind={kind} title={member.name}>
            {index + 1}. {member.name} {note ? <em>{note.toUpperCase()}</em> : <i>No note</i>}
            <input type="text" aria-label={`Reply to ${member.id}`} />
            <button type="button" onClick={() => pick(member.name)}>
              Pick {member.id}
            </button>
          </span>
        )}
      />
      <output>{last}</output>
    </section>
  );
}
