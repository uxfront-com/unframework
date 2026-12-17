import { type SyntheticEvent, useState } from "react";

/**
 * Binds a text field to state as Vue's `v-model` does with its modifiers: it writes on each edit
 * (as the field loses focus when `lazy`), trimmed and cast to a number as asked, and shows a new
 * state unless the focused field already means it. Gives back the field's props, whose `onChange`
 * and `onBlur` return a function that shows the state a listener left.
 */
export function useModelText<T>(
  value: T,
  write: (value: T) => void,
  options: { lazy?: boolean; trim?: boolean; number?: boolean } = {},
): {
  value: string;
  onChange: (event: SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>) => (value: T) => void;
  onFocus: () => void;
  onBlur: () => (value: T) => void;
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
    onChange: (event: SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const typed = event.currentTarget.value;
      setText(typed);
      if (!options.lazy) write(read(typed));
      return (next: T) => show(next, typed, focused);
    },
    onFocus: () => setFocused(true),
    onBlur: () => {
      setFocused(false);
      // The native `change` of a text field: it fires as the field loses focus.
      const typed = options.trim ? text.trim() : text;
      if (options.trim) setText(typed);
      if (options.lazy) write(read(text));
      return (next: T) => show(next, typed, false);
    },
  };
}

/** Vue's `looseToNumber`: the number a text starts with, or the text where it starts with none. */
export function looseToNumber(text: string): number | string {
  const number = Number.parseFloat(text);
  return Number.isNaN(number) ? text : number;
}
