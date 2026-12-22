/** The lazy fields whose text is written to their model, until the next edit: no draft to keep. */
const committed = new WeakSet<Element>();

/**
 * A text control's `v-model` as Vue's `vModelText` runs it: `read` is what the control's text
 * writes, trimmed with `trim` and cast with `number` as `looseToNumber` does; `shown` is the text
 * the control shows for a value, which keeps the person's own text while it is focused and
 * reads as the value (`trim`), holds text not yet written (`lazy`), or casts to it. It is
 * `undefined`, which leaves the control alone, where that text reads as `""`: a half-typed `-`.
 */
export const modelText = {
  read<T>(element: HTMLInputElement | HTMLTextAreaElement, modifiers: TextModifiers): T {
    if (modifiers.lazy && !committed.has(element)) {
      committed.add(element);
      element.addEventListener("input", () => committed.delete(element), { once: true });
    }
    return this.cast(element, modifiers);
  },
  cast<T>(element: HTMLInputElement | HTMLTextAreaElement, modifiers: TextModifiers): T {
    const text = modifiers.trim ? element.value.trim() : element.value;
    const number = Number.parseFloat(text);
    // The state's type: where the text is no number, Vue writes the text, as here.
    return (modifiers.number && !Number.isNaN(number) ? number : text) as T;
  },
  shown(
    element: HTMLInputElement | HTMLTextAreaElement | undefined,
    value: unknown,
    modifiers: TextModifiers,
  ): string | undefined {
    const text = value == null ? "" : String(value);
    if (!element) return text;
    const own = element.value === "" ? undefined : element.value;
    if (element.value === text) return own;
    if (element === document.activeElement && element.type !== "range") {
      const draft = modifiers.lazy && !committed.has(element);
      if (draft || (modifiers.trim && element.value.trim() === text)) {
        return own;
      }
    }
    if (modifiers.number && this.cast(element, modifiers) === value) return own;
    return text;
  },
};

/** The modifiers of a text control's `v-model`. */
export interface TextModifiers {
  trim?: boolean;
  lazy?: boolean;
  number?: boolean;
}
