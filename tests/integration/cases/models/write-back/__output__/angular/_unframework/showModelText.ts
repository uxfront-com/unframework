import { modelText } from "./modelText";

/**
 * Shows a field its model once the field's own listener has run, which may write the model back to
 * the value Angular bound last, so no binding changes (ADR-0150). It sets the field only where its
 * text differs: a half-typed number reads as `""`, and setting that again would wipe it.
 * `left` is for a listener of the field losing focus, which a window that loses it runs too: the
 * field is still the active element there, and keeps the text it has not committed.
 */
export function showModelText(
  field: HTMLInputElement | HTMLTextAreaElement,
  value: unknown,
  modifiers: { trim?: boolean; number?: boolean; left?: boolean } = {},
): void {
  if (modifiers.left && field.ownerDocument.activeElement === field) return;
  const text = modelText(field, value, modifiers);
  if (field.value !== text) field.value = text;
}
