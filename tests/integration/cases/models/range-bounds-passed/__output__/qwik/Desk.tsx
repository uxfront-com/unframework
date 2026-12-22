import Channel from "./Channel";
import Fader from "./Fader";
import LazyFader from "./LazyFader";
import ModelChannel from "./ModelChannel";
import ModelFader from "./ModelFader";
import RestFirst from "./RestFirst";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"form">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const top = useSignal(200);
  const low = useSignal(-50);
  const fine = useSignal(0.5);
  const bus = useSignal(150);
  const aux = useSignal(150);
  const rows = useSignal([{ id: 1, top: 199 }]);

  return (
    <form aria-label="Desk" class={className} style={style} {...attributes}>
      <Fader aria-label="Max, root" start={150} max={top.value} />
      <Fader aria-label="Min, root" start={-20} min={low.value} />
      <Fader aria-label="Step, root" start={2.5} step={fine.value} />
      <Fader aria-label="Static max, root" start={150} max="200" />
      <LazyFader aria-label="Lazy, root" start={150} max={top.value} />
      <Channel name="Max, rest" start={150} max={top.value} />
      <Channel name="Min, rest" start={-20} min={low.value} />
      <Channel name="Step, rest" start={2.5} step={fine.value} />
      <RestFirst name="Max, rest first" start={150} max={top.value} />
      {rows.value.map((row) => (
        <Fader key={row.id} aria-label="Row, root" start={150} max={row.top + 1} />
      ))}
      <ModelFader
        aria-label="Model, root"
        value={bus.value}
        onValueChange$={(value) => (bus.value = value)}
        max={top.value}
      />
      <ModelChannel
        name="Model, rest"
        value={aux.value}
        onValueChange$={(value) => (aux.value = value)}
        max={top.value}
      />
      <output>
        {bus.value} {aux.value}
      </output>
    </form>
  );
});
