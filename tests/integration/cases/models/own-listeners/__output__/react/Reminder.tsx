import { listen } from "./_unframework/listen";
import { mergeRefs } from "./_unframework/mergeRefs";
import { type ComponentPropsWithRef, useLayoutEffect, useMemo, useRef, useState } from "react";

export interface ReminderEvents {
  onHeard?: (line: string) => void;
}

export type ReminderAttributes = Omit<ComponentPropsWithRef<"input">, "onHeard" | "children">;

export default function Reminder({
  onHeard,
  className,
  style,
  checked: _checked,
  onChange,
  ref,
  ...attributes
}: ReminderEvents & ReminderAttributes) {
  const onHeardRef = useRef(onHeard);
  useLayoutEffect(() => {
    onHeardRef.current = onHeard;
  });

  const [reminded, setReminded] = useState(false);
  const remindedRef = useRef(reminded);

  const [remindMeListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", async () => {
        onHeardRef.current?.(`remind ${remindedRef.current}`);
        await Promise.resolve();
      }),
  );

  const rootRef = useMemo(() => mergeRefs(remindMeListeners, ref), [remindMeListeners, ref]);

  return (
    <input
      type="checkbox"
      aria-label="Remind me"
      checked={reminded}
      onChange={(event) => {
        remindedRef.current = event.target.checked;
        setReminded(remindedRef.current);
        onChange?.(event);
      }}
      ref={rootRef}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
