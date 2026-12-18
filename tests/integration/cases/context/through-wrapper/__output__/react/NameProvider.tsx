import { type ComponentPropsWithRef, type ReactNode, createContext, useMemo } from "react";

export interface NameProviderSlots {
  children?: ReactNode;
  title?: ReactNode;
}

export type NameProviderAttributes = Omit<
  ComponentPropsWithRef<"div">,
  "name" | "children" | "title"
>;

export const NameKey = createContext<{ readonly value: string } | undefined>(undefined);

export default function NameProvider({
  name,
  children,
  title,
  className,
  style,
  ...attributes
}: { name: string } & NameProviderSlots & NameProviderAttributes) {
  const value = useMemo(() => name, [name]);
  const nameValue = refObject(value);

  return (
    <NameKey value={nameValue}>
      <div data-part="provider" className={className} style={style} {...attributes}>
        {title}
        {children}
      </div>
    </NameKey>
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
