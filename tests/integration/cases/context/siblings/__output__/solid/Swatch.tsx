import { loadShade } from "./api";
import {
  type ComponentProps,
  type JSX,
  Show,
  Suspense,
  createContext,
  createResource,
  splitProps,
  untrack,
} from "solid-js";

export interface SwatchSlots {
  children?: JSX.Element;
}

export const ShadeKey = createContext<string>();

export default function Swatch(
  props: { name: string; ticks: number } & SwatchSlots &
    Omit<ComponentProps<"section">, "name" | "ticks" | "children" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const [, others] = splitProps(props, ["name", "ticks", "children"]);

  const [awaited] = createResource(async () => {
    const shade = await loadShade(props.name, props.ticks);
    return { shade };
  });

  return (
    <Suspense>
      <Show when={awaited()}>
        {(resolved) => {
          const { shade } = resolved();

          return (
            <ShadeKey.Provider value={untrack(() => props.name)}>
              <section aria-label={shade} {...others}>
                {props.children}
              </section>
            </ShadeKey.Provider>
          );
        }}
      </Show>
    </Suspense>
  );
}
