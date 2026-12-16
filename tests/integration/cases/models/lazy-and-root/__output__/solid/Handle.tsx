import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, splitProps, untrack } from "solid-js";

export interface HandleModels {
  handle?: string;
  onHandleChange?: (value: string) => void;
}

export default function Handle(
  props: HandleModels &
    Omit<ComponentProps<"input">, "handle" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["handle", "onHandleChange"]);

  const [localHandle, setLocalHandle] = createSignal<string>("");
  const handle = () => (props.handle === undefined ? localHandle() : props.handle);

  function setHandle(next: string) {
    setLocalHandle(next);
    props.onHandleChange?.(next);
  }

  return (
    <input
      type="text"
      aria-label="Handle"
      value={untrack(handle)}
      ref={modelText(handle, setHandle, { trim: true })}
      {...others}
    />
  );
}
