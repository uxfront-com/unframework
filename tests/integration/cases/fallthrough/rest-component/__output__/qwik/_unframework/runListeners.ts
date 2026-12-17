import type { QRLEventHandlerMulti } from "@qwik.dev/core";
import { _isSyncQrl } from "@qwik.dev/core/internal";

/**
 * The `sync$` listeners among those a consumer passed for an event. They go before the `$`
 * handler of the element, so Qwik runs them, and their `preventDefault()`, as it dispatches
 * the event.
 */
export function syncListeners<E extends Event, El>(
  listeners: NoInfer<QRLEventHandlerMulti<E, El>>,
): Array<QRLEventHandlerMulti<E, El>> {
  if (Array.isArray(listeners)) return listeners.flatMap((each) => syncListeners<E, El>(each));
  return _isSyncQrl(listeners) ? [listeners] : [];
}

/**
 * Runs the other listeners a consumer passed for an event, in order, after the element's own.
 * None waits for the one before, so an ancestor's listener of the event runs after them all.
 */
export function runListeners<E extends Event, El>(
  listeners: NoInfer<QRLEventHandlerMulti<E, El>>,
  event: E,
  element: El,
): void {
  if (Array.isArray(listeners)) {
    for (const each of listeners) runListeners(each, event, element);
  } else if (!_isSyncQrl(listeners)) {
    void listeners?.(event, element);
  }
}
