import { NameKey } from "./NameProvider";
import { type ComponentPropsWithRef, use, useState } from "react";

export type NameReaderAttributes = Omit<ComponentPropsWithRef<"span">, "children">;

export default function NameReader({ className, style, ...attributes }: NameReaderAttributes) {
  const [none] = useState("none");
  const name = use(NameKey) ?? refObject(none);

  return (
    <span data-part="consumer" className={className} style={style} {...attributes}>
      {name.value}
    </span>
  );
}

/** A provided ref as its consumers read it: a `value` getter over the state. */
function refObject<T>(value: T): { readonly value: T } {
  return {
    get value() {
      return value;
    },
  };
}
