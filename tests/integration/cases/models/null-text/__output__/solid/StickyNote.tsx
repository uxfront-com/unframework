import { type ComponentProps, type JSX, createSignal } from "solid-js";

export default function StickyNote(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [note, setNote] = createSignal<string | null>("");

  return (
    <section aria-label="Sticky note" {...props}>
      <input
        type="text"
        aria-label="Text"
        value={note() ?? ""}
        onInput={(event) => setNote(event.currentTarget.value)}
      />
      <output>{note() === null ? "No note" : `Note: ${note()}`}</output>
      <button type="button" onClick={() => setNote(null)}>
        Clear
      </button>
    </section>
  );
}
