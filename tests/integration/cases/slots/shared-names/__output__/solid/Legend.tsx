import { KeyedFor } from "./_unframework/KeyedFor";
import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface LegendSlots {
  swatch?: (props: { item: string }) => JSX.Element;
  caption?: (props: { item: string }) => JSX.Element;
}

export default function Legend(
  props: { items: string[]; label: string } & LegendSlots &
    Omit<ComponentProps<"ul">, "items" | "label" | "swatch" | "caption" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const [, others] = splitProps(props, ["items", "label", "swatch", "caption"]);

  return (
    <ul aria-label={props.label} {...others}>
      <KeyedFor each={props.items} by={(item) => item}>
        {(item) => (
          <li>
            <span>
              {props.swatch?.({
                get item() {
                  return item.value;
                },
              })}
            </span>{" "}
            <span>
              {props.caption?.({
                get item() {
                  return item.value;
                },
              })}
            </span>
          </li>
        )}
      </KeyedFor>
    </ul>
  );
}
