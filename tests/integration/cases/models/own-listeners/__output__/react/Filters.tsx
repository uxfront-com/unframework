import { listen } from "./_unframework/listen";
import { useModelText } from "./_unframework/useModelText";
import { useOnce } from "./_unframework/useOnce";
import { type ComponentPropsWithRef, useLayoutEffect, useRef, useState } from "react";

export interface FiltersEvents {
  onHeard?: (line: string) => void;
}

export type FiltersAttributes = Omit<ComponentPropsWithRef<"fieldset">, "onHeard" | "children">;

export default function Filters({
  onHeard,
  className,
  style,
  ...attributes
}: FiltersEvents & FiltersAttributes) {
  const onHeardRef = useRef(onHeard);
  useLayoutEffect(() => {
    onHeardRef.current = onHeard;
  });

  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(muted);
  const [query, setQuery] = useState("");
  const queryRef = useRef(query);
  const [alias, setAlias] = useState("");
  const aliasRef = useRef(alias);
  const changeOnce = useOnce();
  const inputOnce = useOnce();
  const inputOnce_1 = useOnce();

  const [inputListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        onHeardRef.current?.(`muted ${mutedRef.current}`);
        if (changeOnce(event)) {
          onHeardRef.current?.(`first muted ${mutedRef.current}`);
        }
      }),
  );

  const aliasField = useModelText(
    alias,
    (value) => {
      aliasRef.current = value;
      setAlias(aliasRef.current);
    },
    { trim: true },
  );

  return (
    <fieldset className={className} style={style} {...attributes}>
      <legend>Filters</legend>
      <label>
        <input
          type="checkbox"
          checked={muted}
          onChange={(event) => {
            mutedRef.current = event.target.checked;
            setMuted(mutedRef.current);
          }}
          ref={inputListeners}
        />
        Muted
      </label>
      <label>
        Query
        <input
          type="text"
          onInput={(event) => {
            queryRef.current = event.currentTarget.value;
            setQuery(queryRef.current);
            if (inputOnce(event)) {
              onHeardRef.current?.(`first query ${queryRef.current}`);
            }
            onHeardRef.current?.(`query ${queryRef.current}`);
          }}
          value={query}
        />
      </label>
      <label>
        Alias
        <input
          type="text"
          value={aliasField.value}
          onFocus={aliasField.onFocus}
          onBlur={aliasField.onBlur}
          onInput={(event) => {
            aliasField.onInput(event);
            if (!inputOnce_1(event)) return;
            onHeardRef.current?.(`first alias ${aliasRef.current}`);
          }}
        />
      </label>
      <p>
        {String(muted)}, {query}, {alias}
      </p>
    </fieldset>
  );
}
