import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, isServer } from "@solidjs/web";
import { omit, untrack } from "solid-js";

export interface HandleModels {
  handle?: string;
  onHandleChange?: (value: string) => void;
}

export default function Handle(
  props: HandleModels &
    Omit<ComponentProps<"input">, "handle" | "class" | "style" | "onChange"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const others = omit(props, "handle", "onHandleChange", "onChange");

  const [localHandle, setLocalHandle] = createState<string>("");
  const handle = () => (props.handle === undefined ? localHandle() : props.handle);

  function setHandle(next: string) {
    setLocalHandle(next);
    props.onHandleChange?.(next);
  }

  return (
    <input
      type="text"
      aria-label="Handle"
      {...(isServer ? { value: untrack(handle) } : {})}
      ref={[
        modelText(handle, setHandle, { trim: true }),
        (element) =>
          element.addEventListener("change", (event) =>
            props.onChange?.(event as Parameters<NonNullable<typeof props.onChange>>[0]),
          ),
      ]}
      {...others}
    />
  );
}
