import Faded from "./Faded";
import Grid from "./Grid";
import Notes from "./Notes";
import Owned from "./Owned";
import Rows from "./Rows";
import Slots from "./Slots";
import type { ComponentPropsWithRef } from "react";

export interface SharedFieldProps {
  part: "rows" | "notes" | "grid" | "slots" | "owned" | "faded";
}

export type SharedFieldAttributes = Omit<ComponentPropsWithRef<"main">, "part" | "children">;

export default function SharedField({
  part,
  className,
  style,
  ...attributes
}: SharedFieldProps & SharedFieldAttributes) {
  return (
    <main className={className} style={style} {...attributes}>
      {part === "rows" ? <Rows /> : null}
      {part === "notes" ? <Notes /> : null}
      {part === "grid" ? <Grid /> : null}
      {part === "slots" ? <Slots /> : null}
      {part === "owned" ? <Owned /> : null}
      {part === "faded" ? <Faded /> : null}
    </main>
  );
}
