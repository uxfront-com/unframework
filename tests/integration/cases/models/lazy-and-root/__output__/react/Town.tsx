import { listen } from "./_unframework/listen";
import { useModelDraft } from "./_unframework/useModelDraft";
import { type ComponentPropsWithRef, useLayoutEffect, useRef, useState } from "react";

export interface TownEvents {
  onHeard?: (line: string) => void;
}

export interface TownModels {
  town?: string;
  onTownChange?: (value: string) => void;
}

export type TownAttributes = Omit<
  ComponentPropsWithRef<"label">,
  "onHeard" | "town" | "onTownChange" | "children"
>;

export default function Town({
  onHeard,
  town: townProp,
  onTownChange,
  className,
  style,
  ...attributes
}: TownEvents & TownModels & TownAttributes) {
  const onHeardRef = useRef(onHeard);
  const onTownChangeRef = useRef(onTownChange);
  useLayoutEffect(() => {
    onHeardRef.current = onHeard;
    onTownChangeRef.current = onTownChange;
  });

  const [localTown, setLocalTown] = useState<{ value: string }>({ value: "" });
  const town = townProp === undefined ? localTown.value : townProp;
  const townRef = useRef(town);

  useLayoutEffect(() => {
    townRef.current = town;
  });

  const [townField, setTownDraft] = useModelDraft(town);

  const [inputListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        townRef.current = (event.currentTarget as HTMLInputElement).value;
        setLocalTown({ value: townRef.current });
        onTownChangeRef.current?.(townRef.current);
        setTownDraft(null);
        onHeardRef.current?.(`town ${townRef.current}`);
      }),
  );

  return (
    <label className={className} style={style} {...attributes}>
      Town
      <input type="text" {...townField} ref={inputListeners} />
    </label>
  );
}
