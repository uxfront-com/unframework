import {
  type ComponentPropsWithRef,
  type KeyboardEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

export interface ControlBaseModels {
  checked?: boolean;
  onCheckedChange?: (value: boolean) => void;
}

export type ControlBaseAttributes = Omit<
  ComponentPropsWithRef<"input">,
  "checked" | "onCheckedChange" | "children"
>;

export default function ControlBase({
  checked: checkedProp,
  onCheckedChange,
  className,
  style,
  onChange,
  onKeyDown,
  ...attributes
}: ControlBaseModels & ControlBaseAttributes) {
  const [localChecked, setLocalChecked] = useState<{ value: boolean }>({ value: false });
  const checked = checkedProp === undefined ? localChecked.value : checkedProp;
  const checkedRef = useRef(checked);

  useLayoutEffect(() => {
    checkedRef.current = checked;
  });

  function toggleOnEnter(event: KeyboardEvent) {
    if (event.key === "Enter") {
      checkedRef.current = !checkedRef.current;
      setLocalChecked({ value: checkedRef.current });
      onCheckedChange?.(checkedRef.current);
    }
  }

  return (
    <input
      type="checkbox"
      role="switch"
      checked={checked}
      onChange={(event) => {
        checkedRef.current = event.target.checked;
        setLocalChecked({ value: checkedRef.current });
        onCheckedChange?.(checkedRef.current);
        onChange?.(event);
      }}
      onKeyDown={(event) => {
        toggleOnEnter(event);
        onKeyDown?.(event);
      }}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
