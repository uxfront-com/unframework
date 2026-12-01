import Plain from "./Plain";
import Rows from "./Rows";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type SwitcherAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Switcher({ className, style, ...attributes }: SwitcherAttributes) {
  const [wide, setWide] = useState(false);
  const wideRef = useRef(wide);
  const Tag = wide ? Rows : Plain;

  return (
    <section aria-label="Switcher" className={className} style={style} {...attributes}>
      <Tag items={["one", "two"]}>
        <em>fill</em>
      </Tag>
      <button
        type="button"
        onClick={() => {
          wideRef.current = !wideRef.current;
          setWide(wideRef.current);
        }}
      >
        Switch
      </button>
    </section>
  );
}
