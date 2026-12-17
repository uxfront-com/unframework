import Faded from "./Faded";
import Grid from "./Grid";
import Notes from "./Notes";
import Owned from "./Owned";
import Rows from "./Rows";
import Slots from "./Slots";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Show, omit } from "solid-js";

export interface SharedFieldProps {
  part: "rows" | "notes" | "grid" | "slots" | "owned" | "faded";
}

export default function SharedField(
  props: SharedFieldProps &
    Omit<ComponentProps<"main">, "part" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "part");

  return (
    <main {...others}>
      <Show when={props.part === "rows"}>
        <Rows />
      </Show>
      <Show when={props.part === "notes"}>
        <Notes />
      </Show>
      <Show when={props.part === "grid"}>
        <Grid />
      </Show>
      <Show when={props.part === "slots"}>
        <Slots />
      </Show>
      <Show when={props.part === "owned"}>
        <Owned />
      </Show>
      <Show when={props.part === "faded"}>
        <Faded />
      </Show>
    </main>
  );
}
