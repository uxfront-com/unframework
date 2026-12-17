import MovedSlot from "./MovedSlot";
import OneRowSlot from "./OneRowSlot";
import TwiceSlot from "./TwiceSlot";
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

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const both = useSignal<number | string>(1);
  const one = useSignal<number | string>(1);
  const moved = useSignal<number | string>(1);

  const currentBoth = both.value;
  const bothCopies = useConstant((): Set<HTMLInputElement> => new Set());
  const currentOne = one.value;
  const oneCopies = useConstant((): Set<HTMLInputElement> => new Set());
  const currentMoved = moved.value;
  const movedCopies = useConstant((): Set<HTMLInputElement> => new Set());

  return (
    <section aria-label="Slots" class={className} style={style} {...attributes}>
      <TwiceSlot
        label="Twice"
        default$={() => (
          <input
            type="number"
            aria-label="Both"
            ref={(element) => modelCopies.show(bothCopies, element, currentBoth)}
            value={modelCopies.shown(bothCopies, currentBoth, { number: true })}
            onInput$={(_, element) => (both.value = modelText.read(element, { number: true }))}
          />
        )}
      />
      <OneRowSlot
        label="Row"
        default$={() => (
          <input
            type="number"
            aria-label="One"
            ref={(element) => modelCopies.show(oneCopies, element, currentOne)}
            value={modelCopies.shown(oneCopies, currentOne, { number: true })}
            onInput$={(_, element) => (one.value = modelText.read(element, { number: true }))}
          />
        )}
      />
      <MovedSlot
        label="Place"
        default$={() => (
          <input
            type="number"
            aria-label="Moved"
            ref={(element) => modelCopies.show(movedCopies, element, currentMoved)}
            value={modelCopies.shown(movedCopies, currentMoved, { number: true })}
            onInput$={(_, element) => (moved.value = modelText.read(element, { number: true }))}
          />
        )}
      />
      <output>
        [{both.value}] [{one.value}] [{moved.value}]
      </output>
    </section>
  );
});
