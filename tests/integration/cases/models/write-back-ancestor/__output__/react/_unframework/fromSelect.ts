import type { SyntheticEvent } from "react";

/**
 * Whether an event comes from a `<select>` in the element that listens. React runs the select's own
 * `onChange` after every native listener, so the element hears this one in its `onChange`.
 */
export function fromSelect(event: Event | SyntheticEvent): boolean {
  const target = event.target as Element;
  return target.localName === "select" && (event.currentTarget as Element).contains(target);
}
