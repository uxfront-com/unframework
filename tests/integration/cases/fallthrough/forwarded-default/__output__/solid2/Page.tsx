import Forward from "./Forward";
import ObjectForward from "./ObjectForward";
import type { ComponentProps, JSX } from "@solidjs/web";

export default function Page(
  props: Omit<ComponentProps<"div">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  return (
    <div {...props}>
      <Forward id="forwarded" data-extra="yes">
        Run
      </Forward>
      <ObjectForward id="object" data-extra="yes">
        Go
      </ObjectForward>
      <Forward id="empty" data-extra="yes" />
    </div>
  );
}
