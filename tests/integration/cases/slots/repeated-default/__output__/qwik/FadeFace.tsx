import {
  type TransitionState,
  runTransition,
  stopTransition,
  transition,
} from "./_unframework/transition";
import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
  useConstant,
  useSignal,
  useVisibleTask$,
} from "@qwik.dev/core";

export interface FadeFaceSlots {
  default$?: QRL<() => JSXOutput>;
}

export default component$<
  { bold: boolean } & FadeFaceSlots &
    Omit<PropsOf<"div">, "bold" | "default$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ bold, default$, class: className, style, ...attributes }) => {
  const faceState = useConstant((): TransitionState => ({
    current: bold ? 0 : 1,
    elements: [],
    entering: [],
  }));
  const faceShown = useSignal<number[]>([bold ? 0 : 1].filter((index) => index >= 0));
  useVisibleTask$(
    ({ track }) => {
      const next = track(() => (bold ? 0 : 1));
      const previous = faceState.current;
      if (next === previous) return;
      faceState.current = next;
      if (next >= 0) {
        // Shown again while it leaves: its leave stops, and it stays as it is.
        stopTransition(faceState.elements[next]);
        if (!faceShown.value.includes(next)) {
          faceState.entering.push(next);
          faceShown.value = [...faceShown.value, next];
          // Qwik renders the branch within the frame, unless a condition around the transition
          // hides it: then the mark goes, so the element it shows later enters only with appear.
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              const left = faceState.entering.indexOf(next);
              if (left >= 0) faceState.entering.splice(left, 1);
            }),
          );
        }
      }
      const leaving = previous < 0 ? undefined : faceState.elements[previous];
      if (!leaving) {
        faceShown.value = faceShown.value.filter((index) => index !== previous);
        return;
      }
      runTransition(leaving, "face", "leave", () => {
        if (faceState.current !== previous)
          faceShown.value = faceShown.value.filter((index) => index !== previous);
      });
    },
    { strategy: "document-ready" },
  );

  return (
    <div class={["fade-face", className]} style={style} {...attributes}>
      <>
        {faceShown.value.includes(0) && (
          <b class="face" ref={transition(faceState, "face", 0, false)}>
            {default$?.()}
          </b>
        )}
        {faceShown.value.includes(1) && (
          <i class="face" ref={transition(faceState, "face", 1, false)}>
            {default$?.()}
          </i>
        )}
      </>
    </div>
  );
});
