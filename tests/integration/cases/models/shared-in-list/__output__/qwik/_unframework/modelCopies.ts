import { type TextModifiers, modelText } from "./modelText";

/**
 * The text of a control that one `v-model` prints more than once (ADR-0154): the copy the person
 * types in keeps its own text, as `modelText` says, and every other copy shows the model.
 */
export const modelCopies = {
  /** What Qwik sets on every copy: nothing while the focused one keeps text of its own. */
  shown(
    copies: ReadonlySet<HTMLInputElement | HTMLTextAreaElement>,
    value: unknown,
    modifiers: TextModifiers,
  ): string | undefined {
    const text = modelText.shown(undefined, value, modifiers);
    const copy = [...copies].find((each) => this.focused(each));
    return copy && modelText.shown(copy, value, modifiers) !== text ? undefined : text;
  },
  /** Adds a copy, and shows it the model unless the person types in it. */
  show<T extends HTMLInputElement | HTMLTextAreaElement>(
    copies: Set<T>,
    copy: T,
    value: unknown,
  ): void {
    copies.add(copy);
    // Qwik's server render calls a ref too, with no DOM: there the `value` alone shows the model.
    if (typeof document === "undefined" || this.focused(copy)) return;
    const text = modelText.shown(undefined, value, {});
    if (text !== undefined && copy.value !== text) copy.value = text;
  },
  focused(copy: HTMLInputElement | HTMLTextAreaElement): boolean {
    if (typeof document === "undefined") return false;
    return (copy.getRootNode() as Document | ShadowRoot).activeElement === copy;
  },
};
