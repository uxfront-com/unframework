import { ref } from "@uxfront/unframework";

import Channel from "./Channel.uf.tsx";
import Fader from "./Fader.uf.tsx";
import LazyFader from "./LazyFader.uf.tsx";
import ModelChannel from "./ModelChannel.uf.tsx";
import ModelFader from "./ModelFader.uf.tsx";
import RestFirst from "./RestFirst.uf.tsx";

// Slider components whose bounds their consumer passes, which the browser's own would change.
export default function Desk() {
  const top = ref(200);
  const low = ref(-50);
  const fine = ref(0.5);
  const bus = ref(150);
  const aux = ref(150);
  const rows = ref([{ id: 1, top: 199 }]);
  return (
    <form aria-label="Desk">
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
      <ModelFader aria-label="Model, root" v-model:value={bus.value} max={top.value} />
      <ModelChannel name="Model, rest" v-model:value={aux.value} max={top.value} />
      <output>
        {bus.value} {aux.value}
      </output>
    </form>
  );
}
