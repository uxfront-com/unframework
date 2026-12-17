import Faded from "./Faded";
import Grid from "./Grid";
import Notes from "./Notes";
import Owned from "./Owned";
import Rows from "./Rows";
import Slots from "./Slots";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export interface SharedFieldProps {
  part: "rows" | "notes" | "grid" | "slots" | "owned" | "faded";
}

export default component$<
  SharedFieldProps &
    Omit<PropsOf<"main">, "part" | "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ part, class: className, style, ...attributes }) => {
  return (
    <main class={className} style={style} {...attributes}>
      <>{part === "rows" ? <Rows /> : null}</>
      <>{part === "notes" ? <Notes /> : null}</>
      <>{part === "grid" ? <Grid /> : null}</>
      <>{part === "slots" ? <Slots /> : null}</>
      <>{part === "owned" ? <Owned /> : null}</>
      {part === "faded" ? <Faded /> : null}
    </main>
  );
});
