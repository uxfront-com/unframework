import Rows from "./Rows";
import { type ComponentProps, splitProps } from "solid-js";

export default function Names(
  props: { names: string[]; ordered?: boolean } & Omit<
    ComponentProps<typeof Rows>,
    "names" | "ordered" | "row" | "rows"
  >,
) {
  const [, others] = splitProps(props, ["names", "ordered", "class"]);

  return (
    <Rows
      rows={props.names}
      ordered={props.ordered}
      class={props.class ? `names ${props.class}` : "names"}
      {...others}
      row={(slotProps) => <span>{slotProps.row}</span>}
    />
  );
}
