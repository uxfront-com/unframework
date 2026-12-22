import { type ComponentPropsWithRef, useState } from "react";

export interface GuestFieldModels {
  name?: string;
  onNameChange?: (value: string) => void;
}

export type GuestFieldAttributes = Omit<
  ComponentPropsWithRef<"input">,
  "name" | "onNameChange" | "children"
>;

export default function GuestField({
  name: nameProp,
  onNameChange,
  className,
  style,
  value: _value,
  onInput,
  ...attributes
}: GuestFieldModels & GuestFieldAttributes) {
  const [localName, setLocalName] = useState<{ value: string }>({ value: "" });
  const name = nameProp === undefined ? localName.value : nameProp;

  return (
    <input
      type="text"
      aria-label="Guest"
      value={name}
      onInput={(event) => {
        setLocalName({ value: event.currentTarget.value });
        onNameChange?.(event.currentTarget.value);
        onInput?.(event);
      }}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
