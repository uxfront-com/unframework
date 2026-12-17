import { type ComponentPropsWithRef, useRef, useState } from "react";

export type NoteEditorAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function NoteEditor({ className, style, ...attributes }: NoteEditorAttributes) {
  const [note, setNote] = useState("Buy milk");
  const noteRef = useRef(note);

  const [textCaret] = useState(() => (element: HTMLTextAreaElement | null) => {
    if (element) {
      const text = element.value;
      element.value = "";
      element.value = text;
    }
  });

  return (
    <section aria-label="Note" className={className} style={style} {...attributes}>
      <textarea
        aria-label="Text"
        value={note}
        onInput={(event) => {
          noteRef.current = event.currentTarget.value;
          setNote(noteRef.current);
        }}
        ref={textCaret}
      />
      <output>{note.length} characters</output>
      <button
        type="button"
        onClick={() => {
          noteRef.current = "";
          setNote(noteRef.current);
        }}
      >
        Discard
      </button>
    </section>
  );
}
