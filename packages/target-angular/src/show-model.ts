// What shows a `v-model` again after the component's own code wrote it back (ADR-0153). One render
// covers the control's write and the write back, so the bound value equals the one Angular bound
// last and Angular sets no property. These helpers compare with the control instead, or with the
// child's own model, once that render is done.

/** Names an export of `@angular/core` in the helper's file: its local name there. */
export type CoreName = (name: string, type?: boolean) => string;

/** `injectShowModel`: what a native control's write ends with. */
export function showModelCode(name: string, modelText: string, core: CoreName): string {
	return `/**
 * Shows a control its model again once Angular has rendered, where other code may have written the
 * model back to the value Angular bound last (ADR-0153). It leaves alone a field the person has
 * typed in since, which writes its model again.
 */
function ${name}(): (
  control: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  model: ${core("Signal", true)}<unknown>,
  modifiers?: { trim?: boolean; number?: boolean },
) => void {
  const injector = ${core("inject")}(${core("Injector")});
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
        const text = ${modelText}(control, value, modifiers);
        if (text !== entered) control.value = text;
      }
    };
    ${core("afterNextRender")}(show, { injector });
  };
}`;
}

/** `injectShowChildModel`: what a component's `v-model:name` ends with. */
export function showChildModelCode(name: string, core: CoreName): string {
	return `/**
 * Hands a child its model again once Angular has rendered, where other code may have written the
 * model back to the value Angular bound last (ADR-0153). The child's own model holds what the child
 * wrote until then. A child that render removed takes no value.
 */
function ${name}(): (child: object, name: string, model: ${core("Signal", true)}<unknown>) => void {
  const injector = ${core("inject")}(${core("Injector")});
  return (child, name, model) => {
    const inputs = ${core("reflectComponentType")}(child.constructor as ${core("Type", true)}<unknown>)!.inputs;
    // A model may have an alias: the parent binds that, and the class has its own name for it.
    const member = inputs.find(({ templateName }) => templateName === name)!.propName;
    const own = (child as Record<string, ${core("ModelSignal", true)}<unknown>>)[member]!;
    const show = () => {
      try {
        own.subscribe(() => {}).unsubscribe();
      } catch {
        // NG0953: the child is gone, and setting its model would warn.
        return;
      }
      if (own() !== model()) own.set(model());
    };
    ${core("afterNextRender")}(show, { injector });
  };
}`;
}
