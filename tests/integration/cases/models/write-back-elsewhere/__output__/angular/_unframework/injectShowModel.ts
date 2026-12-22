import { modelText } from "./modelText";
import { Injector, type Signal, afterNextRender, inject } from "@angular/core";

/**
 * Shows a control its model again once Angular has rendered, where other code may have written the
 * model back to the value Angular bound last (ADR-0153). It leaves alone a field the person has
 * typed in since, which writes its model again.
 */
export function injectShowModel(): (
  control: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  model: Signal<unknown>,
  modifiers?: { trim?: boolean; number?: boolean },
) => void {
  const injector = inject(Injector);
  return (control, model, modifiers = {}) => {
    const entered = control.value;
    const show = () => {
      const value = model();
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
      } else if (control.value === entered) {
        const text = modelText(control, value, modifiers);
        if (text !== entered) control.value = text;
      }
    };
    afterNextRender(show, { injector });
  };
}
