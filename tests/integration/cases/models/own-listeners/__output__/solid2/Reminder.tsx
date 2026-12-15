import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface ReminderEvents {
  onHeard?: (line: string) => void;
}

export default function Reminder(
  props: ReminderEvents &
    Omit<ComponentProps<"input">, "class" | "style" | "onChange"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const others = omit(props, "onHeard", "onChange");

  const [reminded, setReminded] = createState(false);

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
