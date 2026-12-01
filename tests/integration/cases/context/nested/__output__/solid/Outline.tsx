import Level from "./Level";
import { type ComponentProps, splitProps } from "solid-js";

export default function Outline(
  props: Omit<ComponentProps<typeof Level>, "title" | "children"> & {
    title?: ComponentProps<typeof Level>["title"];
  },
) {
  const [, others] = splitProps(props, ["title"]);

  return (
    <Level title={props.title ?? "Book"} {...others}>
      <Level title="Part">
        <Level title="Chapter" />
      </Level>
      <Level title="Appendix" />
    </Level>
  );
}
