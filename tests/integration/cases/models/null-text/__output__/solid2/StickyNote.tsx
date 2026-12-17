import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";

export default function StickyNote(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [note, setNote] = createState<string | null>("");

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
