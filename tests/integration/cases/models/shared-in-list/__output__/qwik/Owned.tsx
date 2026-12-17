import OneRowSlot from "./OneRowSlot";
import TwiceSlot from "./TwiceSlot";
import { modelCopies } from "./_unframework/modelCopies";
import { modelText } from "./_unframework/modelText";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useConstant,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const one = useSignal<number | string>(1);
  const both = useSignal<number | string>(1);
  const story = useSignal("");
  const oneField = useSignal<HTMLInputElement>();
  const bothField = useSignal<HTMLInputElement>();
  const storyField = useSignal<HTMLTextAreaElement>();
  const held = useSignal("");

  const check = $(() => {
    held.value = [rendered(bothField.value)?.tagName, rendered(storyField.value)?.tagName].join(
      " ",
    );
  });

  const currentOne = one.value;
  const oneCopies = useConstant((): Set<HTMLInputElement> => new Set());
  const currentBoth = both.value;
  const bothCopies = useConstant((): Set<HTMLInputElement> => new Set());
  const currentStory = story.value;
  const storyCopies = useConstant((): Set<HTMLTextAreaElement> => new Set());

  return (
    <section aria-label="Owned" class={className} style={style} {...attributes}>
      <OneRowSlot
        label="Row"
        default$={() => (
          <input
            type="number"
            aria-label="One"
            ref={(element) => {
              oneField.value = element;
              modelCopies.show(oneCopies, element, currentOne);
            }}
            value={modelCopies.shown(oneCopies, currentOne, { number: true })}
            onInput$={(_, element) => (one.value = modelText.read(element, { number: true }))}
          />
        )}
      />
      <TwiceSlot
        label="Twice"
        default$={() => (
          <input
            type="number"
            aria-label="Both"
            ref={(element) => {
              bothField.value = element;
              modelCopies.show(bothCopies, element, currentBoth);
            }}
            value={modelCopies.shown(bothCopies, currentBoth, { number: true })}
            onInput$={(_, element) => (both.value = modelText.read(element, { number: true }))}
          />
        )}
      />
      <TwiceSlot
        label="Pages"
        default$={() => (
          <textarea
            aria-label="Story"
            ref={(element) => {
              storyField.value = element;
              modelCopies.show(storyCopies, element, currentStory);
            }}
            value={modelCopies.shown(storyCopies, currentStory, { trim: true })}
            onInput$={(_, element) => (story.value = modelText.read(element, { trim: true }))}
          />
        )}
      />
      <button type="button" onClick$={() => rendered(oneField.value)?.focus()}>
        Focus
      </button>
      <button type="button" onClick$={check}>
        Check
      </button>
      <output>
        [{one.value}] [{both.value}] [{story.value}] {held.value}
      </output>
    </section>
  );
});

/**
 * The element a template ref holds while it is in the document, else `null`: Qwik keeps a
 * removed element in its ref, where a template ref is empty once its element is gone (ADR-0049).
 */
function rendered<T extends Element>(element: T | undefined): T | null {
  return element?.isConnected ? element : null;
}
