import { listen } from "./_unframework/listen";
import { useModelDraft } from "./_unframework/useModelDraft";
import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

export type NotesAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

const rows = ["a", "b"];

export default function Notes({ className, style, ...attributes }: NotesAttributes) {
  const [title, setTitle] = useState("");
  const [place, setPlace] = useState("Rome");
  const [count, setCount] = useState<number | string>(1);
  const [story, setStory] = useState("");
  const [placeField, setPlaceDraft] = useModelDraft(place);

  const [inputListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        setPlace((event.currentTarget as HTMLInputElement).value);
        setPlaceDraft(null);
      }),
  );

  const [textareaCaret] = useState(() => (element: HTMLTextAreaElement | null) => {
    if (element) {
      const text = element.value;
      element.value = "";
      element.value = text;
    }
  });

  const titleField = useModelText(title, setTitle, { trim: true });
  const countField = useModelText(count, setCount, { number: true });
  const storyField = useModelText(story, setStory, { trim: true });

  return (
    <section aria-label="Notes" className={className} style={style} {...attributes}>
      {rows.map((row) => (
        <p key={row}>
          <input aria-label={`Title ${row}`} {...titleField} />
          <input aria-label={`Place ${row}`} {...placeField} ref={inputListeners} />
          <input aria-label={`Count ${row}`} {...countField} />
          <textarea aria-label={`Story ${row}`} {...storyField} ref={textareaCaret} />
        </p>
      ))}
      <output>
        [{title}] [{place}] [{count}] [{story}]
      </output>
    </section>
  );
}
