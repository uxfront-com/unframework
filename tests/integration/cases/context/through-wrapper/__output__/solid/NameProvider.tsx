import { type ComponentProps, type JSX, createContext, createMemo, splitProps } from "solid-js";

export interface NameProviderSlots {
  children?: JSX.Element;
  title?: JSX.Element;
}

export const NameKey = createContext<{ readonly value: string }>();

export default function NameProvider(
  props: { name: string } & NameProviderSlots &
    Omit<ComponentProps<"div">, "name" | "children" | "title" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const [, others] = splitProps(props, ["name", "children", "title"]);

  const value = createMemo(() => props.name);

  return (
    <NameKey.Provider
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
    </NameKey.Provider>
  );
}
