import Check from "./Check";
import Choice from "./Choice";
import Toggle from "./Toggle";
import { KeyedFor } from "./_unframework/KeyedFor";
import { clearedRef } from "./_unframework/clearedRef";
import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";

const channels = ["email", "sms"];

const sizes = ["S", "M"];

export default function Settings(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [log, setLog] = createState<string[]>([]);
  let agree: HTMLInputElement | null = null;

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
    <section aria-label="Settings" {...props}>
      <form aria-label="Notifications" onChange={() => record("form change")}>
        <KeyedFor each={channels} by={(channel) => channel}>
          {(channel) => (
            <Toggle
              label={channel.value}
              onInput={(event) => input(channel.value, event)}
              onChange={(event) => change(channel.value, event)}
            />
          )}
        </KeyedFor>
        <Toggle
          label="Muted"
          onClick={(event) => event.preventDefault()}
          onChange={(event) => change("muted", event)}
        />
      </form>
      <Check
        ref={clearedRef(
          (element) => {
            agree = element;
          },
          () => {
            agree = null;
          },
        )}
        label="Agree"
        onToggled={() => record(`agree toggled, ref on ${agree?.localName}`)}
        onInput={(event) => input("agree", event)}
        onChange={(event) => change("agree", event)}
      />
      <div role="radiogroup" aria-label="Size">
        <KeyedFor each={sizes} by={(size) => size}>
          {(size) => (
            <Choice
              value={size.value}
              onPick={(value) => record(`pick ${value}`)}
              onChange={(event) => change("size", event)}
            />
          )}
        </KeyedFor>
      </div>
      <ol aria-label="Log">
        <KeyedFor each={log()} by={(entry, index) => index}>
          {(entry) => <li>{entry.value}</li>}
        </KeyedFor>
      </ol>
    </section>
  );
}
