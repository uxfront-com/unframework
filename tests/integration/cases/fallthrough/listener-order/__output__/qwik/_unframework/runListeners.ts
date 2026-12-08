import type { QRLEventHandlerMulti } from "@qwik.dev/core";

/**
 * Runs the listeners a consumer passed for an event, in order, after the element's own: none
 * waits for the one before, as the DOM runs an element's listeners, so an ancestor's listener
 * of the event runs after them all.
 */
export function runListeners<E extends Event, El>(
  listeners: NoInfer<QRLEventHandlerMulti<E, El>>,
  event: E,
  element: El,
): void {
  if (Array.isArray(listeners)) {
    for (const listener of listeners) runListeners(listener, event, element);
  } else {
    void listeners?.(event, element);
  }
}
