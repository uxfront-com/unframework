import { listen } from "./_unframework/listen";
import { mergeRefs } from "./_unframework/mergeRefs";
import { type ComponentPropsWithRef, useLayoutEffect, useMemo, useRef, useState } from "react";

export interface PledgeEvents {
  onHeard?: (line: string) => void;
}

export type PledgeAttributes = Omit<ComponentPropsWithRef<"input">, "onHeard" | "children">;

export default function Pledge({
  onHeard,
  className,
  style,
  checked: _checked,
  onChange,
  ref,
  ...attributes
}: PledgeEvents & PledgeAttributes) {
  const onHeardRef = useRef(onHeard);
  useLayoutEffect(() => {
    onHeardRef.current = onHeard;
  });

  const [pledged, setPledged] = useState(false);
  const pledgedRef = useRef(pledged);

  const [pledgeListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", () => onHeardRef.current?.(`own ${pledgedRef.current}`)),
  );

  const rootRef = useMemo(() => mergeRefs(pledgeListeners, ref), [pledgeListeners, ref]);

  return (
    <input
      type="checkbox"
      aria-label="Pledge"
      checked={pledged}
      onChange={(event) => {
        pledgedRef.current = event.target.checked;
        setPledged(pledgedRef.current);
        onChange?.(event);
      }}
      ref={rootRef}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
