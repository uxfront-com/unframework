import { later } from "./later";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  untrack,
  useComputed$,
} from "@qwik.dev/core";

export default component$<
  { hint: string } & Omit<PropsOf<"input">, "hint" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ hint, class: className, style, ...attributes }) => {
  const textLoad = useComputed$(() => untrack(() => later(hint)));
  const text = textLoad.value;

  return <input type="button" value={text} class={className} style={style} {...attributes} />;
});
