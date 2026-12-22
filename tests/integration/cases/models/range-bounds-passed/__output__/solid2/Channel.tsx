import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit, untrack } from "solid-js";

interface ChannelProps {
  name: string;
  start: number;
}

export default function Channel(
  props: ChannelProps &
    Omit<ComponentProps<"input">, "name" | "start" | "class" | "style" | "onChange" | "ref"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    } & Pick<ComponentProps<"label">, "ref">,
) {
  const rest = omit(omit(props, "name", "start", "ref", "onChange"), (name) =>
    String(name).startsWith("data-uf-"),
  );

  const [level, setLevel] = createState(untrack(() => props.start));

  return (
    <label {...scopeAttributes(props)} ref={props.ref}>
      {props.name}{" "}
      <input
        type="range"
        value={untrack(level)}
        ref={[
          modelText(level, setLevel, { number: true }),
          (element) =>
            element.addEventListener("change", (event) =>
              props.onChange?.(event as Parameters<NonNullable<typeof props.onChange>>[0]),
            ),
        ]}
        {...rest}
      />
    </label>
  );
}
