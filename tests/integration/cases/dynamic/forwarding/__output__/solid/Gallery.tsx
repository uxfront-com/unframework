import Frame from "./Frame";
import type { ComponentProps, JSX } from "solid-js";

export default function Gallery(
  props: Omit<ComponentProps<"div">, "style"> & { style?: JSX.CSSProperties },
) {
  return (
    <div {...props}>
      <Frame label="Card" wide={false} title={"Sunset"}>
        <p>Warm light.</p>
      </Frame>
      <Frame label="Panel" wide={true} title={"Dawn"}>
        <p>First light.</p>
      </Frame>
      <Frame label="Empty" wide={true} />
      <Frame label="Bare" wide={false} />
    </div>
  );
}
