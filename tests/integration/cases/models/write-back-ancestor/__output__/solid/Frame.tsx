import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface FrameEvents {
  onEdited?: () => void;
}

export interface FrameSlots {
  children?: JSX.Element;
}

export default function Frame(
  props: FrameEvents &
    FrameSlots &
    Omit<ComponentProps<"div">, "children" | "style" | "onInput"> & {
      style?: JSX.CSSProperties;
      onInput?: Extract<ComponentProps<"div">["onInput"], (event: never) => void>;
    },
) {
  const [, others] = splitProps(props, ["onEdited", "children", "onInput"]);

  return (
    <div
      onInput={(event) => {
        props.onEdited?.();
        props.onInput?.(event);
      }}
      {...others}
    >
      {props.children}
    </div>
  );
}
