import { type SyntheticEvent, useState } from "react";

/**
 * What a lazy field shows: what the person types, until its `change` listener writes the state and
 * clears the draft, or the state changes. Gives back the field's props and the draft's setter.
 */
export function useModelDraft(
  value: unknown,
): [
  {
    value: string;
    onChange: (event: SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  },
  (draft: null) => void,
] {
  const [draft, setDraft] = useState<string | null>(null);
  const [shown, setShown] = useState(value);
  if (!Object.is(shown, value)) {
    setShown(value);
    setDraft(null);
  }
  return [
    {
      value: draft ?? String(value ?? ""),
      onChange: (event) => setDraft(event.currentTarget.value),
    },
    setDraft,
  ];
}
