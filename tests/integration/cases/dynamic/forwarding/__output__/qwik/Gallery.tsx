import Frame from "./Frame";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"div">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  return (
    <div class={className} style={style} {...attributes}>
      <Frame
        label="Card"
        wide={false}
        default$={() => <p>Warm light.</p>}
        title$={() => "Sunset"}
      />
      <Frame label="Panel" wide={true} default$={() => <p>First light.</p>} title$={() => "Dawn"} />
      <Frame label="Empty" wide={true} />
      <Frame label="Bare" wide={false} />
    </div>
  );
});
