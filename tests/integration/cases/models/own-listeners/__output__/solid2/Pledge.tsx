import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface PledgeEvents {
  onHeard?: (line: string) => void;
}

export default function Pledge(
  props: PledgeEvents &
    Omit<ComponentProps<"input">, "class" | "style" | "onChange"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const others = omit(props, "onHeard", "onChange");

  const [pledged, setPledged] = createState(false);

  return (
    <input
      type="checkbox"
      aria-label="Pledge"
      checked={pledged()}
      onChange={(event) => {
        setPledged(event.currentTarget.checked);
        props.onHeard?.(`own ${pledged()}`);
        props.onChange?.(event);
      }}
      {...others}
    />
  );
}
