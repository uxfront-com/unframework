import Listing from "./Listing";
import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface ResultsSlots {
  empty?: ReactNode;
}

export type ResultsAttributes = Omit<
  ComponentPropsWithRef<"div">,
  "searching" | "emptyLabel" | "empty" | "children"
>;

export default function Results({
  searching,
  emptyLabel,
  empty,
  className,
  style,
  ...attributes
}: { searching: boolean; emptyLabel: string } & ResultsSlots & ResultsAttributes) {
  return (
    <div className={cx("results", className)} style={style} {...attributes}>
      <Listing label="Else" empty={searching ? <p>None</p> : (empty ?? emptyLabel)} />
      <Listing label="Then" empty={!searching ? (empty ?? emptyLabel) : <p>None</p>} />
      <Listing label="And" empty={!searching ? (empty ?? emptyLabel) : null} />
      <Listing label="Element" empty={searching ? <p>None</p> : <em>{empty ?? emptyLabel}</em>} />
      <Listing
        label="Nested"
        empty={!searching ? emptyLabel === "" ? <p>Blank</p> : (empty ?? emptyLabel) : <p>None</p>}
      />
    </div>
  );
}
