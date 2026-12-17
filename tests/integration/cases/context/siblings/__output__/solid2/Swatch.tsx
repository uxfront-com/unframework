import { enumeratedValue } from "./_unframework/enumeratedValue";
import { loadShade } from "./api";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Loading, Show, createContext, createMemo, omit, untrack } from "solid-js";

export interface SwatchSlots {
  children?: JSX.Element;
}

export const ShadeKey = createContext<string | null>(null);

export default function Swatch(
  props: { name: string; ticks: number } & SwatchSlots &
    Omit<ComponentProps<"section">, "name" | "ticks" | "children" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "name", "ticks", "children");

  const awaited = createMemo(async () => {
    const shade = await untrack(() => loadShade(props.name, props.ticks));
    return { shade };
  });

  return (
    <Loading>
      <Show when={awaited()} keyed>
        {(resolved) => {
          const { shade } = resolved;

          return (
            <ShadeKey value={untrack(() => props.name)}>
              <section aria-label={enumeratedValue(shade)} {...others}>
                {props.children}
              </section>
            </ShadeKey>
          );
        }}
      </Show>
    </Loading>
  );
}
