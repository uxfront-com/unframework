import Listing from "./Listing";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Show, omit } from "solid-js";

export interface ResultsSlots {
  empty?: JSX.Element;
}

export default function Results(
  props: { searching: boolean; emptyLabel: string } & ResultsSlots &
    Omit<ComponentProps<"div">, "searching" | "emptyLabel" | "empty" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "searching", "emptyLabel", "empty", "class");

  return (
    <div class={props.class ? `results ${props.class}` : "results"} {...others}>
      <Listing
        label="Else"
        empty={
          <Show when={props.searching} fallback={props.empty ?? props.emptyLabel}>
            <p>None</p>
          </Show>
        }
      />
      <Listing
        label="Then"
        empty={
          <Show when={!props.searching} fallback={<p>None</p>}>
            {props.empty ?? props.emptyLabel}
          </Show>
        }
      />
      <Listing
        label="And"
        empty={<Show when={!props.searching}>{props.empty ?? props.emptyLabel}</Show>}
      />
      <Listing
        label="Element"
        empty={
          <Show when={props.searching} fallback={<em>{props.empty ?? props.emptyLabel}</em>}>
            <p>None</p>
          </Show>
        }
      />
      <Listing
        label="Nested"
        empty={
          <Show when={!props.searching} fallback={<p>None</p>}>
            <Show when={props.emptyLabel === ""} fallback={props.empty ?? props.emptyLabel}>
              <p>Blank</p>
            </Show>
          </Show>
        }
      />
    </div>
  );
}
