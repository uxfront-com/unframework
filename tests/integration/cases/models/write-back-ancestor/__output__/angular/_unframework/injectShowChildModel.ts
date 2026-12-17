import {
  Injector,
  type ModelSignal,
  type Signal,
  type Type,
  afterNextRender,
  inject,
  reflectComponentType,
} from "@angular/core";

/**
 * Hands a child its model again once Angular has rendered, where other code may have written the
 * model back to the value Angular bound last (ADR-0153). The child's own model holds what the child
 * wrote until then. A child that render removed takes no value.
 */
export function injectShowChildModel(): (
  child: object,
  name: string,
  model: Signal<unknown>,
) => void {
  const injector = inject(Injector);
  return (child, name, model) => {
    const inputs = reflectComponentType(child.constructor as Type<unknown>)!.inputs;
    // A model may have an alias: the parent binds that, and the class has its own name for it.
    const member = inputs.find(({ templateName }) => templateName === name)!.propName;
    const own = (child as Record<string, ModelSignal<unknown>>)[member]!;
    const show = () => {
      try {
        own.subscribe(() => {}).unsubscribe();
      } catch {
        // NG0953: the child is gone, and setting its model would warn.
        return;
      }
      if (own() !== model()) own.set(model());
    };
    afterNextRender(show, { injector });
  };
}
