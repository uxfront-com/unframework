import Check from "./Check";
import Choice from "./Choice";
import Toggle from "./Toggle";
import { listen } from "./_unframework/listen";
import { mergeRefs } from "./_unframework/mergeRefs";
import { type ComponentPropsWithRef, type SyntheticEvent, useMemo, useRef, useState } from "react";

export type SettingsAttributes = Omit<ComponentPropsWithRef<"form">, "children">;

const channels = ["email", "sms"];

const sizes = ["S", "M"];

export default function Settings({ className, style, ref, ...attributes }: SettingsAttributes) {
  const [log, setLog] = useState<string[]>([]);
  const logRef = useRef(log);

  function record(line: string) {
    logRef.current = [...logRef.current, line];
    setLog(logRef.current);
  }

  function input(name: string, event: SyntheticEvent) {
    record(`${name}: input on ${(event.currentTarget as Element).localName}`);
  }

  function change(name: string, event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    record(`${name}: change on ${target.localName} checked=${target.checked}`);
  }

  const [settingsListeners] = useState(
    () => (element: Element | null) => listen(element, "change", () => record("form change")),
  );

  const [choiceListeners] = useState(
    () => (element: Element | null) => listen(element, "change", (event) => change("size", event)),
  );

  const [checkListeners] = useState(
    () => (element: Element | null) => listen(element, "change", (event) => change("agree", event)),
  );

  const [toggleListeners] = useState(
    () => (element: Element | null) => listen(element, "change", (event) => change("muted", event)),
  );

  const rootRef = useMemo(() => mergeRefs(settingsListeners, ref), [settingsListeners, ref]);

  return (
    <form aria-label="Settings" ref={rootRef} className={className} style={style} {...attributes}>
      {channels.map((channel) => (
        <Toggle
          key={channel}
          label={channel}
          onInput={(event) => input(channel, event)}
          ref={(element) => listen(element, "change", (event) => change(channel, event))}
        />
      ))}
      {sizes.map((size) => (
        <Choice
          key={size}
          value={size}
          onPick={(value) => record(`pick ${value}`)}
          ref={choiceListeners}
        />
      ))}
      <Check label="Agree" onInput={(event) => input("agree", event)} ref={checkListeners} />
      <Toggle label="Muted" onClick={(event) => event.preventDefault()} ref={toggleListeners} />
      <ol aria-label="Log">
        {log.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </form>
  );
}
