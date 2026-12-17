import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface FrameEvents {
  onEdited?: () => void;
}

export interface FrameSlots {
  children?: JSX.Element;
}

export default function Frame(
  props: FrameEvents &
    FrameSlots &
    Omit<ComponentProps<"div">, "children" | "class" | "style" | "onInput"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onInput?: Extract<ComponentProps<"div">["onInput"], (event: never) => void>;
    },
) {
  const others = omit(props, "onEdited", "children", "onInput");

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
