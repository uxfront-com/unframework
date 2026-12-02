import Plain from "./Plain";
import Rows from "./Rows";
import { type ComponentProps, type JSX, createSignal } from "solid-js";
import { Dynamic } from "solid-js/web";

export default function Switcher(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [wide, setWide] = createSignal(false);

  return (
    <section aria-label="Switcher" {...props}>
      <Dynamic component={wide() ? Rows : Plain} items={["one", "two"]}>
        <em>fill</em>
      </Dynamic>
      <button type="button" onClick={() => setWide(!wide())}>
        Switch
      </button>
    </section>
  );
}
