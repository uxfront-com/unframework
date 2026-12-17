import { type SyntheticEvent, useState } from "react";

/**
 * Binds a text field to state as Vue's `v-model` does with its modifiers: it writes on each edit,
 * trimmed and cast to a number as asked, and shows a new state unless the focused field already
 * means it. `owned` says the state is the component's own, so a write that another undoes in the
 * same event shows too. Gives back the field's props, whose `onInput` returns a function that
 * shows the state a listener left.
 */
export function useModelText<T>(
  value: T,
  write: (value: T) => void,
  options: { trim?: boolean; number?: boolean; owned?: boolean } = {},
): {
  value: string;
  onInput: (event: SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>) => (value: T) => void;
  onFocus: () => void;
  onBlur: () => void;
} {
  const [text, setText] = useState(() => String(value ?? ""));
  const [shown, setShown] = useState(value);
  const [focused, setFocused] = useState(false);
  const read = (typed: string): T => {
    const trimmed = options.trim ? typed.trim() : typed;
    return (options.number ? looseToNumber(trimmed) : trimmed) as T;
  };
  const show = (next: T, typed: string, editing: boolean) => {
    const current = options.number && !/^0\d/.test(typed) ? looseToNumber(typed) : typed;
    // The focused field keeps what the person typed where it already means the state.
    const kept =
      current === (next ?? "") || (editing && options.trim && typed.trim() === (next ?? ""));
    if (!kept) setText(String(next ?? ""));
  };
  if (!Object.is(shown, value)) {
    setShown(value);
    show(value, text, focused);
  }
  return {
    value: text,
    onInput: (event: SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const typed = event.currentTarget.value;
      const next = read(typed);
      setText(typed);
      if (options.owned) setShown(next);
      write(next);
      return (left: T) => show(left, typed, focused);
    },
    onFocus: () => setFocused(true),
    onBlur: () => {
      setFocused(false);
      // The native `change` of a text field, where Vue trims its text: it fires as the field loses
      // focus.
      if (options.trim) setText(text.trim());
    },
  };
}

/** Vue's `looseToNumber`: the number a text starts with, or the text where it starts with none. */
export function looseToNumber(text: string): number | string {
  const number = Number.parseFloat(text);
  return Number.isNaN(number) ? text : number;
}
