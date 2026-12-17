import type { Signal } from "@qwik.dev/core";

/**
 * Keeps what a child wrote to its model, which the parent passes it for one render before the model
 * itself (ADR-0153). Qwik renders in a microtask, so the next task comes after that render.
 */
export function passModel<T>(written: Signal<{ value: T } | undefined>, value: T): void {
  written.value = { value };
  setTimeout(() => {
    written.value = undefined;
  });
}
