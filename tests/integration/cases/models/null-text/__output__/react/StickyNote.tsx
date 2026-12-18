import { type ComponentPropsWithRef, useRef, useState } from "react";

export type StickyNoteAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function StickyNote({ className, style, ...attributes }: StickyNoteAttributes) {
  const [note, setNote] = useState<string | null>("");
  const noteRef = useRef(note);

  return (
    <section aria-label="Sticky note" className={className} style={style} {...attributes}>
      <input
        type="text"
        aria-label="Text"
        value={note ?? ""}
        onInput={(event) => {
          noteRef.current = event.currentTarget.value;
          setNote(noteRef.current);
        }}
      />
      <output>{note === null ? "No note" : `Note: ${note}`}</output>
      <button
        type="button"
        onClick={() => {
          noteRef.current = null;
          setNote(noteRef.current);
        }}
      >
        Clear
      </button>
    </section>
  );
}
