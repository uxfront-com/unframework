import { createRenderEffect } from "solid-js";

/** Shows a checkbox's or a radio's state as its model is written, also back to what it was. */
export function modelChecked(checked: () => boolean): (field: HTMLInputElement) => void {
  let bound: HTMLInputElement | undefined;
  // Created here, as the `ref` is evaluated: Solid 2 creates no computation in a `ref` callback.
  createRenderEffect(checked, (next) => {
    if (bound) bound.checked = next;
  });
  return (field) => {
    bound = field;
    if (!field.isConnected) field.checked = checked();
  };
}
