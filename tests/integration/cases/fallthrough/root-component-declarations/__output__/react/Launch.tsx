import Primary from "./Primary";
import type { ComponentPropsWithRef } from "react";

export type LaunchAttributes = Omit<ComponentPropsWithRef<typeof Primary>, "text" | "children">;

export default function Launch({
  text,
  className,
  style,
  ...attributes
}: { text: string } & LaunchAttributes) {
  return <Primary text={text} className={className} style={style} {...attributes} />;
}
