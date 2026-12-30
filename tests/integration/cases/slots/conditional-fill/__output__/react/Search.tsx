import Results from "./Results";
import type { ComponentPropsWithRef } from "react";

export type SearchAttributes = Omit<
  ComponentPropsWithRef<"main">,
  "filled" | "searching" | "children"
>;

export default function Search({
  filled,
  searching,
  className,
  style,
  ...attributes
}: { filled: boolean; searching: boolean } & SearchAttributes) {
  return (
    <main className={className} style={style} {...attributes}>
      {filled ? (
        <Results searching={searching} emptyLabel="No rows" empty="Add a row" />
      ) : (
        <Results searching={searching} emptyLabel="No rows" />
      )}
    </main>
  );
}
