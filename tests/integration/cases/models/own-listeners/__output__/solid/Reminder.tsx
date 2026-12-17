import { type ComponentProps, type JSX, createSignal, splitProps } from "solid-js";

export interface ReminderEvents {
  onHeard?: (line: string) => void;
}

export default function Reminder(
  props: ReminderEvents &
    Omit<ComponentProps<"input">, "style" | "onChange"> & {
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const [, others] = splitProps(props, ["onHeard", "onChange"]);

  const [reminded, setReminded] = createSignal(false);

  return (
    <input
      type="checkbox"
      aria-label="Remind me"
      checked={reminded()}
      onChange={(event) => {
        setReminded(event.currentTarget.checked);
        (async () => {
          props.onHeard?.(`remind ${reminded()}`);
          await Promise.resolve();
        })();
        props.onChange?.(event);
      }}
      {...others}
    />
  );
}
