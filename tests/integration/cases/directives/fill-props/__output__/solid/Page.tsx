import Picker from "./Picker";
import { vTrace } from "./vTrace";
import { type ComponentProps, type JSX, splitProps } from "solid-js";

export default function Page(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["class"]);

  return (
    <section class={props.class ? `page ${props.class}` : "page"} aria-label="Page" {...others}>
      <Picker
        option={(slotProps) => (
          <span
            data-name={`option-${slotProps.option.id}`}
            ref={vTrace(() => slotProps.option.label)}
          >
            {slotProps.option.label}
          </span>
        )}
      />
    </section>
  );
}
