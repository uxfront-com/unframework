import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

import Listing from "./Listing.uf.tsx";

// Each fill of the listing's `empty` slot is a condition that renders the results' own `empty`
// slot in a branch: the else branch, the then branch, the right of `&&`, inside an element, and in
// a condition inside a branch.
export default function Results({
  searching,
  emptyLabel,
}: {
  searching: boolean;
  emptyLabel: string;
}) {
  const slots = defineSlots<{ empty?(): Element }>();
  return (
    <div class="results">
      <Listing label="Else">
        {{ empty: () => <>{searching ? <p>None</p> : (slots.empty?.() ?? emptyLabel)}</> }}
      </Listing>
      <Listing label="Then">
        {{ empty: () => <>{!searching ? (slots.empty?.() ?? emptyLabel) : <p>None</p>}</> }}
      </Listing>
      <Listing label="And">
        {{ empty: () => <>{!searching && (slots.empty?.() ?? emptyLabel)}</> }}
      </Listing>
      <Listing label="Element">
        {{
          empty: () => <>{searching ? <p>None</p> : <em>{slots.empty?.() ?? emptyLabel}</em>}</>,
        }}
      </Listing>
      <Listing label="Nested">
        {{
          empty: () => (
            <>
              {!searching ? (
                emptyLabel === "" ? (
                  <p>Blank</p>
                ) : (
                  (slots.empty?.() ?? emptyLabel)
                )
              ) : (
                <p>None</p>
              )}
            </>
          ),
        }}
      </Listing>
    </div>
  );
}
