import { type TextModifiers, modelText } from "./modelText";

/**
 * Shows the control the person changed last its model, which other code may have written back to
 * the value Qwik set last (ADR-0153). Text goes through `modelText`.
 */
export function showModel(
  control: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | undefined,
  value: unknown,
  modifiers: TextModifiers = {},
): void {
  if (!control) return;
  const values: unknown[] = Array.isArray(value) ? value : [value];
  const holds = (text: string) => values.some((each) => String(each) === text);
  if ("options" in control) {
    for (const option of control.options) {
      const selected = holds(option.value);
      if (option.selected !== selected) option.selected = selected;
    }
  } else if (control.type === "checkbox") {
    const box = control as HTMLInputElement;
    box.checked = Array.isArray(value) ? holds(box.value) : Boolean(value);
  } else if (control.type === "radio") {
    const { form, name } = control;
    // A radio can belong to a form it isn't inside, through its form attribute.
    const root = control.getRootNode() as ParentNode;
    for (const radio of root.querySelectorAll<HTMLInputElement>('input[type="radio"]')) {
      const grouped = radio === control || (name && radio.name === name && radio.form === form);
      if (grouped) radio.checked = holds(radio.value);
    }
  } else {
    const text = modelText.shown(control, value, modifiers);
    if (text !== undefined && control.value !== text) control.value = text;
  }
}
