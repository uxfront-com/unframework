import Listing from "./Listing";
import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface ResultsSlots {
  empty$?: QRL<() => JSXOutput>;
}

export default component$<
  { searching: boolean; emptyLabel: string } & ResultsSlots &
    Omit<PropsOf<"div">, "searching" | "emptyLabel" | "empty$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ searching, emptyLabel, empty$, class: className, style, ...attributes }) => {
  return (
    <div class={["results", className]} style={style} {...attributes}>
      <Listing
        label="Else"
        empty$={() => <>{searching ? <p>None</p> : (empty$?.() ?? emptyLabel)}</>}
      />
      <Listing
        label="Then"
        empty$={() => <>{!searching ? (empty$?.() ?? emptyLabel) : <p>None</p>}</>}
      />
      <Listing label="And" empty$={() => <>{!searching ? (empty$?.() ?? emptyLabel) : null}</>} />
      <Listing
        label="Element"
        empty$={() => (searching ? <p>None</p> : <em>{empty$?.() ?? emptyLabel}</em>)}
      />
      <Listing
        label="Nested"
        empty$={() => (
          <>
            {!searching ? (
              emptyLabel === "" ? (
                <p>Blank</p>
              ) : (
                (empty$?.() ?? emptyLabel)
              )
            ) : (
              <p>None</p>
            )}
          </>
        )}
      />
    </div>
  );
});
