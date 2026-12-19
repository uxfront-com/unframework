import Forward from "./Forward";
import ObjectForward from "./ObjectForward";
import type { ComponentPropsWithRef } from "react";

export type PageAttributes = Omit<ComponentPropsWithRef<"div">, "children">;

export default function Page({ className, style, ...attributes }: PageAttributes) {
  return (
    <div className={className} style={style} {...attributes}>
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
