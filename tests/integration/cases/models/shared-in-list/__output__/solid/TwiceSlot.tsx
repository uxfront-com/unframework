import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface TwiceSlotSlots {
  children?: JSX.Element;
}

export default function TwiceSlot(
  props: { label: string } & TwiceSlotSlots &
    Omit<ComponentProps<"div">, "label" | "children" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["label", "children"]);

  return (
    <div {...others}>
      <div role="group" aria-label={`${props.label} first`}>
        {props.children}
      </div>
      <div role="group" aria-label={`${props.label} second`}>
        {props.children}
      </div>
    </div>
  );
}
