import Frame from "./Frame";
import type { ComponentPropsWithRef } from "react";

export type GalleryAttributes = Omit<ComponentPropsWithRef<"div">, "children">;

export default function Gallery({ className, style, ...attributes }: GalleryAttributes) {
  return (
    <div className={className} style={style} {...attributes}>
      <Frame label="Card" wide={false} title="Sunset">
        <p>Warm light.</p>
      </Frame>
      <Frame label="Panel" wide={true} title="Dawn">
        <p>First light.</p>
      </Frame>
      <Frame label="Empty" wide={true} />
      <Frame label="Bare" wide={false} />
    </div>
  );
}
