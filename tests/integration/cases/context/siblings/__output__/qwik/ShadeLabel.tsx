import { ShadeKey } from "./Swatch";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useContext,
} from "@qwik.dev/core";

export default component$<
  { place: string } & Omit<PropsOf<"p">, "place" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ place, class: className, style, ...attributes }) => {
  const shade = useContext(ShadeKey, (provided?) => (provided === undefined ? "none" : provided));

  return (
    <p class={className} style={style} {...attributes}>
      {place}: {shade}
    </p>
  );
});
