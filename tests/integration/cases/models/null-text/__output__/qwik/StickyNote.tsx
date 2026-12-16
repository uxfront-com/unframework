import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const note = useSignal<string | null>("");

  const currentNote = note.value;

  return (
    <section aria-label="Sticky note" class={className} style={style} {...attributes}>
      <input
        type="text"
        aria-label="Text"
        value={currentNote ?? ""}
        onInput$={(_, element) => (note.value = element.value)}
      />
      <output>{note.value === null ? "No note" : `Note: ${note.value}`}</output>
      <button type="button" onClick$={() => (note.value = null)}>
        Clear
      </button>
    </section>
  );
});
