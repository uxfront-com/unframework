import { ref } from "@uxfront/unframework";

export default function StickyNote() {
  const note = ref<string | null>("");
  return (
    <section aria-label="Sticky note">
      <input type="text" aria-label="Text" v-model={note.value} />
      <output>{note.value === null ? "No note" : `Note: ${note.value}`}</output>
      <button type="button" onClick={() => (note.value = null)}>
        Clear
      </button>
    </section>
  );
}
