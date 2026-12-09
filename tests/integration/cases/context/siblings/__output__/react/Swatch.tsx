import { SetupPending } from "./_unframework/SetupPending";
import { loadShade } from "./api";
import {
  type ComponentPropsWithRef,
  type ReactNode,
  Suspense,
  createContext,
  use,
  useState,
} from "react";

export interface SwatchSlots {
  children?: ReactNode;
}

export type SwatchAttributes = Omit<
  ComponentPropsWithRef<"section">,
  "name" | "ticks" | "children"
>;

export const ShadeKey = createContext<string | undefined>(undefined);

async function swatchSetup({ name, ticks }: { name: string; ticks: number }) {
  const shade = await loadShade(name, ticks);
  return { shade };
}

export default function Swatch(
  props: { name: string; ticks: number } & SwatchSlots & SwatchAttributes,
) {
  const [setup] = useState(() => swatchSetup(props));
  const [settled, setSettled] = useState(false);

  return (
    <Suspense fallback={<SetupPending setup={setup} onSettled={setSettled} />}>
      <SwatchResolved {...props} setup={setup} settled={settled} />
    </Suspense>
  );
}

function SwatchResolved({
  name,
  children,
  className,
  style,
  ticks: _ticks,
  setup,
  settled: _settled,
  ...attributes
}: { name: string; ticks: number } & SwatchSlots &
  SwatchAttributes & { setup: ReturnType<typeof swatchSetup>; settled: boolean }) {
  const { shade } = use(setup);

  const [shadeValue] = useState(name);

  return (
    <ShadeKey value={shadeValue}>
      <section aria-label={shade} className={className} style={style} {...attributes}>
        {children}
      </section>
    </ShadeKey>
  );
}
