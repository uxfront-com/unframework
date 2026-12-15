import Late from "./Late";
import type { ComponentPropsWithoutRef, Ref } from "react";

export type LateRootAttributes = Omit<
  ComponentPropsWithoutRef<typeof Late>,
  "name" | "children"
> & { ref?: Ref<HTMLAnchorElement | HTMLButtonElement> };

export default function LateRoot({
  name,
  className,
  style,
  ...attributes
}: { name: string } & LateRootAttributes) {
  return <Late name={name} className={className} style={style} popover="auto" {...attributes} />;
}
