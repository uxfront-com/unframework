import Forward from "./Forward";
import ObjectForward from "./ObjectForward";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"div">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  return (
    <div class={className} style={style} {...attributes}>
      <Forward id="forwarded" data-extra="yes" default$={() => "Run"} />
      <ObjectForward id="object" data-extra="yes">
        Go
      </ObjectForward>
      <Forward id="empty" data-extra="yes" />
    </div>
  );
});
