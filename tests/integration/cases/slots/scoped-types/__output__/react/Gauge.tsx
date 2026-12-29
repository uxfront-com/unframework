import { cx } from "./_unframework/cx";
import { type ComponentPropsWithRef, type ReactNode, useMemo, useRef, useState } from "react";

export interface GaugeSlots {
  renderReading?: (props: {
    size: `${number}px`;
    path: `/users/${string}`;
    pair: [string, number];
    level: "low" | "high";
  }) => ReactNode;
  renderUnit?: (props: { size: `${number}px`; count: number }) => ReactNode;
}

export type GaugeAttributes = Omit<
  ComponentPropsWithRef<"div">,
  "renderReading" | "renderUnit" | "children"
>;

export default function Gauge({
  renderReading,
  renderUnit,
  className,
  style,
  ...attributes
}: GaugeSlots & GaugeAttributes) {
  const [width, setWidth] = useState(10);
  const widthRef = useRef(width);
  const [user] = useState("x");
  const doubled = useMemo(() => width * 2, [width]);

  return (
    <div className={cx("gauge", className)} style={style} {...attributes}>
      <p>
        {renderReading?.({
          size: `${width}px`,
          path: `/users/${user}`,
          pair: [user, width],
          level: width > 10 ? "high" : "low",
        })}
      </p>
      <p>{renderUnit?.({ size: width > 10 ? `${width}px` : "0px", count: doubled })}</p>
      <button
        type="button"
        onClick={() => {
          widthRef.current = 20;
          setWidth(widthRef.current);
        }}
      >
        Grow
      </button>
    </div>
  );
}
