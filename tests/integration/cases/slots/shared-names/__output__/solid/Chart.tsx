import Legend from "./Legend";
import { type ComponentProps, type JSX, splitProps } from "solid-js";

export default function Chart(
  props: { series: string[] } & Omit<ComponentProps<"div">, "series" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const [, others] = splitProps(props, ["series"]);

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
