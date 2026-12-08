import Check from "./Check";
import Choice from "./Choice";
import Toggle from "./Toggle";
import { KeyedFor } from "./_unframework/KeyedFor";
import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

const channels = ["email", "sms"];

const sizes = ["S", "M"];

export default function Settings(
  props: Omit<ComponentProps<"form">, "class" | "style" | "onChange"> & {
    class?: string;
    style?: JSX.CSSProperties;
    onChange?: Extract<ComponentProps<"form">["onChange"], (event: never) => void>;
  },
) {
  const others = omit(props, "onChange");

  const [log, setLog] = createState<string[]>([]);

  function record(line: string) {
    setLog([...log(), line]);
  }

  function input(name: string, event: Event) {
    record(`${name}: input on ${(event.currentTarget as Element).localName}`);
  }

  function change(name: string, event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    record(`${name}: change on ${target.localName} checked=${target.checked}`);
  }

  return (
    <form
      aria-label="Settings"
      onChange={(event) => {
        record("form change");
        props.onChange?.(event);
      }}
      {...others}
    >
      <KeyedFor each={channels} by={(channel) => channel}>
        {(channel) => (
          <Toggle
            label={channel.value}
            onInput={(event) => input(channel.value, event)}
            onChange={(event) => change(channel.value, event)}
          />
        )}
      </KeyedFor>
      <KeyedFor each={sizes} by={(size) => size}>
        {(size) => (
          <Choice
            value={size.value}
            onPick={(value) => record(`pick ${value}`)}
            onChange={(event) => change("size", event)}
          />
        )}
      </KeyedFor>
      <Check
        label="Agree"
        onInput={(event) => input("agree", event)}
        onChange={(event) => change("agree", event)}
      />
      <Toggle
        label="Muted"
        onClick={(event) => event.preventDefault()}
        onChange={(event) => change("muted", event)}
      />
      <ol aria-label="Log">
        <KeyedFor each={log()} by={(entry, index) => index}>
          {(entry) => <li>{entry.value}</li>}
        </KeyedFor>
      </ol>
    </form>
  );
}
