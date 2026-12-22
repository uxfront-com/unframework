import Channel from "./Channel";
import Fader from "./Fader";
import LazyFader from "./LazyFader";
import ModelChannel from "./ModelChannel";
import ModelFader from "./ModelFader";
import RestFirst from "./RestFirst";
import { type ComponentPropsWithRef, useState } from "react";

export type DeskAttributes = Omit<ComponentPropsWithRef<"form">, "children">;

export default function Desk({ className, style, ...attributes }: DeskAttributes) {
  const [top] = useState(200);
  const [low] = useState(-50);
  const [fine] = useState(0.5);
  const [bus, setBus] = useState(150);
  const [aux, setAux] = useState(150);
  const [rows] = useState([{ id: 1, top: 199 }]);

  return (
    <form aria-label="Desk" className={className} style={style} {...attributes}>
      <Fader start={150} aria-label="Max, root" max={top} />
      <Fader start={-20} aria-label="Min, root" min={low} />
      <Fader start={2.5} aria-label="Step, root" step={fine} />
      <Fader start={150} aria-label="Static max, root" max="200" />
      <LazyFader start={150} aria-label="Lazy, root" max={top} />
      <Channel name="Max, rest" start={150} max={top} />
      <Channel name="Min, rest" start={-20} min={low} />
      <Channel name="Step, rest" start={2.5} step={fine} />
      <RestFirst name="Max, rest first" start={150} max={top} />
      {rows.map((row) => (
        <Fader key={row.id} start={150} aria-label="Row, root" max={row.top + 1} />
      ))}
      <ModelFader value={bus} onValueChange={setBus} aria-label="Model, root" max={top} />
      <ModelChannel name="Model, rest" value={aux} onValueChange={setAux} max={top} />
      <output>
        {bus} {aux}
      </output>
    </form>
  );
}
