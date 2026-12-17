import { modelCopies } from "./_unframework/modelCopies";
import { modelText } from "./_unframework/modelText";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useConstant,
  useSignal,
} from "@qwik.dev/core";

const rows = ["a", "b"];

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const title = useSignal("");
  const place = useSignal("Rome");
  const count = useSignal<number | string>(1);
  const story = useSignal("");

  const currentTitle = title.value;
  const titleCopies = useConstant((): Set<HTMLInputElement> => new Set());
  const currentPlace = place.value;
  const placeCopies = useConstant((): Set<HTMLInputElement> => new Set());
  const currentCount = count.value;
  const countCopies = useConstant((): Set<HTMLInputElement> => new Set());
  const currentStory = story.value;
  const storyCopies = useConstant((): Set<HTMLTextAreaElement> => new Set());

  return (
    <section aria-label="Notes" class={className} style={style} {...attributes}>
      {rows.map((row) => (
        <p key={row}>
          <input
            aria-label={`Title ${row}`}
            ref={(element) => modelCopies.show(titleCopies, element, currentTitle)}
            value={modelCopies.shown(titleCopies, currentTitle, { trim: true })}
            onInput$={(_, element) => (title.value = modelText.read(element, { trim: true }))}
          />
          <input
            aria-label={`Place ${row}`}
            ref={(element) => modelCopies.show(placeCopies, element, currentPlace)}
            value={modelCopies.shown(placeCopies, currentPlace, { lazy: true })}
            onChange$={(_, element) => (place.value = modelText.read(element, { lazy: true }))}
          />
          <input
            aria-label={`Count ${row}`}
            ref={(element) => modelCopies.show(countCopies, element, currentCount)}
            value={modelCopies.shown(countCopies, currentCount, { number: true })}
            onInput$={(_, element) => (count.value = modelText.read(element, { number: true }))}
          />
          <textarea
            aria-label={`Story ${row}`}
            ref={(element) => modelCopies.show(storyCopies, element, currentStory)}
            value={modelCopies.shown(storyCopies, currentStory, { trim: true })}
            onInput$={(_, element) => (story.value = modelText.read(element, { trim: true }))}
          />
        </p>
      ))}
      <output>
        [{title.value}] [{place.value}] [{count.value}] [{story.value}]
      </output>
    </section>
  );
});
