import Plain from "./Plain";
import Rows from "./Rows";
import { createState } from "./_unframework/createState";
import { type ComponentProps, Dynamic, type JSX } from "@solidjs/web";

export default function Switcher(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [wide, setWide] = createState(false);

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
