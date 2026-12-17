import OneRowSlot from "./OneRowSlot";
import TwiceSlot from "./TwiceSlot";
import { modelCopies } from "./_unframework/modelCopies";
import { modelText } from "./_unframework/modelText";
import { type TransitionState, transition } from "./_unframework/transition";
import {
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
  const bare = useSignal<number | string>(1);
  const oneField = useSignal<HTMLInputElement>();
  const bothField = useSignal<HTMLInputElement>();
  const held = useSignal("");

  const fadeState = useConstant((): TransitionState => ({
    current: 0,
    elements: [],
    entering: [],
  }));
  const fadeState_1 = useConstant((): TransitionState => ({
    current: 0,
    elements: [],
    entering: [],
  }));
  const fadeState_2 = useConstant((): TransitionState => ({
    current: 0,
    elements: [],
    entering: [],
  }));

  const currentOne = one.value;
  const oneCopies = useConstant((): Set<HTMLInputElement> => new Set());
  const currentBoth = both.value;
  const bothCopies = useConstant((): Set<HTMLInputElement> => new Set());
  const currentBare = bare.value;
  const bareCopies = useConstant((): Set<HTMLInputElement> => new Set());

  return (
    <section aria-label="Faded" class={className} style={style} {...attributes}>
      <OneRowSlot
        label="Row"
        default$={() => (
          <input
            type="number"
            aria-label="One"
            ref={transition(fadeState, "fade", 0, false, (element) => {
              oneField.value = element as HTMLInputElement;
              modelCopies.show(oneCopies, element as HTMLInputElement, currentOne);
            })}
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
            ref={transition(fadeState_1, "fade", 0, false, (element) => {
              bothField.value = element as HTMLInputElement;
              modelCopies.show(bothCopies, element as HTMLInputElement, currentBoth);
            })}
            value={modelCopies.shown(bothCopies, currentBoth, { number: true })}
            onInput$={(_, element) => (both.value = modelText.read(element, { number: true }))}
          />
        )}
      />
      <TwiceSlot
        label="Bare"
        default$={() => (
          <input
            type="number"
            aria-label="Bare"
            ref={transition(fadeState_2, "fade", 0, false, (element) =>
              modelCopies.show(bareCopies, element as HTMLInputElement, currentBare),
            )}
            value={modelCopies.shown(bareCopies, currentBare, { number: true })}
            onInput$={(_, element) => (bare.value = modelText.read(element, { number: true }))}
          />
        )}
      />
      <button type="button" onClick$={() => rendered(oneField.value)?.focus()}>
        Focus
      </button>
      <button
        type="button"
        onClick$={() => (held.value = rendered(bothField.value)?.tagName ?? "")}
      >
        Check
      </button>
      <output>
        [{one.value}] [{both.value}] [{bare.value}] {held.value}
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
