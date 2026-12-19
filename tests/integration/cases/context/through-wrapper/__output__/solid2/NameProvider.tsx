import type { ComponentProps, JSX } from "@solidjs/web";
import { createContext, omit } from "solid-js";

export interface NameProviderSlots {
  children?: JSX.Element;
  title?: JSX.Element;
}

export const NameKey = createContext<{ readonly value: string } | null>(null);

export default function NameProvider(
  props: { name: string } & NameProviderSlots &
    Omit<ComponentProps<"div">, "name" | "children" | "title" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "name", "children", "title");

  const value = () => props.name;

  return (
    <NameKey
      value={{
        get value() {
          return value();
        },
      }}
    >
      <div data-part="provider" {...others}>
        {props.title}
        {props.children}
      </div>
    </NameKey>
  );
}
