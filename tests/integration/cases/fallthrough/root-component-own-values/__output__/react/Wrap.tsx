import Accent from "./Accent";
import type { ComponentPropsWithRef } from "react";

export type WrapAttributes = Omit<ComponentPropsWithRef<typeof Accent>, "text" | "children">;

export default function Wrap({
  text,
  className,
  style,
  ...attributes
}: { text: string } & WrapAttributes) {
  return <Accent text={text} className={className} style={style} {...attributes} />;
}
