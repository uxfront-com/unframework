import Legend from "./Legend";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export default function Chart(
  props: { series: string[] } & Omit<ComponentProps<"div">, "series" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "series");

  return (
    <div {...others}>
      <Legend
        items={props.series}
        label="Series"
        swatch={(slotProps) => <b>{slotProps.item.slice(0, 1)}</b>}
        caption={(slotProps) => <i>{slotProps.item}</i>}
      />
      <Legend
        items={props.series}
        label="Captions"
        caption={(slotProps) => <span>{slotProps.item.toUpperCase()}</span>}
      />
    </div>
  );
}
