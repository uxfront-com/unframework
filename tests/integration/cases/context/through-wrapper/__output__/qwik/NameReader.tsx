import { NameKey } from "./NameProvider";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useContext,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"span">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const none = useSignal("none");
  const name = useContext(NameKey, (provided?) => (provided === undefined ? none : provided));

  return (
    <span data-part="consumer" class={className} style={style} {...attributes}>
      {name.value}
    </span>
  );
});
