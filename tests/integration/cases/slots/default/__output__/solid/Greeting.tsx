import Panel from "./Panel";
import { type ComponentProps, splitProps } from "solid-js";

export default function Greeting(
  props: { name: string } & Omit<ComponentProps<typeof Panel>, "name" | "title" | "children"> & {
      title?: ComponentProps<typeof Panel>["title"];
    },
) {
  const [, others] = splitProps(props, ["name", "title"]);

  return (
    <Panel title={props.title ?? "Welcome"} {...others}>
      <p>
        Hello, <strong>{props.name}</strong>!
      </p>
      <p>Your children render in the panel.</p>
    </Panel>
  );
}
