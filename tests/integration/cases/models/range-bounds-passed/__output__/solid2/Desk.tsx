import Channel from "./Channel";
import Fader from "./Fader";
import LazyFader from "./LazyFader";
import ModelChannel from "./ModelChannel";
import ModelFader from "./ModelFader";
import RestFirst from "./RestFirst";
import { KeyedFor } from "./_unframework/KeyedFor";
import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";

export default function Desk(
  props: Omit<ComponentProps<"form">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [top] = createState(200);
  const [low] = createState(-50);
  const [fine] = createState(0.5);
  const [bus, setBus] = createState(150);
  const [aux, setAux] = createState(150);
  const [rows] = createState([{ id: 1, top: 199 }]);

  return (
    <form aria-label="Desk" {...props}>
      <Fader aria-label="Max, root" start={150} max={top()} />
      <Fader aria-label="Min, root" start={-20} min={low()} />
      <Fader aria-label="Step, root" start={2.5} step={fine()} />
      <Fader aria-label="Static max, root" start={150} max="200" />
      <LazyFader aria-label="Lazy, root" start={150} max={top()} />
      <Channel name="Max, rest" start={150} max={top()} />
      <Channel name="Min, rest" start={-20} min={low()} />
      <Channel name="Step, rest" start={2.5} step={fine()} />
      <RestFirst name="Max, rest first" start={150} max={top()} />
      <KeyedFor each={rows()} by={(row) => row.id}>
        {(row) => <Fader aria-label="Row, root" start={150} max={row.value.top + 1} />}
      </KeyedFor>
      <ModelFader aria-label="Model, root" value={bus()} onValueChange={setBus} max={top()} />
      <ModelChannel name="Model, rest" value={aux()} onValueChange={setAux} max={top()} />
      <output>
        {bus()} {aux()}
      </output>
    </form>
  );
}
