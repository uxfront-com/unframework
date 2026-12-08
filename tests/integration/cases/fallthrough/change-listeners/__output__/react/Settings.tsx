import Check from "./Check";
import Choice from "./Choice";
import Toggle from "./Toggle";
import { listen } from "./_unframework/listen";
import { type ComponentPropsWithRef, type SyntheticEvent, useRef, useState } from "react";

export type SettingsAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

const channels = ["email", "sms"];

const sizes = ["S", "M"];

export default function Settings({ className, style, ...attributes }: SettingsAttributes) {
  const [log, setLog] = useState<string[]>([]);
  const logRef = useRef(log);
  const agree = useRef<HTMLInputElement>(null);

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

  const [notificationsListeners] = useState(
    () => (element: Element | null) => listen(element, "change", () => record("form change")),
  );

  const [toggleListeners] = useState(
    () => (element: Element | null) => listen(element, "change", (event) => change("muted", event)),
  );

  const [agreeListeners] = useState(() => (element: HTMLInputElement | null) => {
    agree.current = element;
    const stop = listen(element, "change", (event) => change("agree", event));
    return () => {
      agree.current = null;
      stop();
    };
  });

  const [choiceListeners] = useState(
    () => (element: Element | null) => listen(element, "change", (event) => change("size", event)),
  );

  return (
    <section aria-label="Settings" className={className} style={style} {...attributes}>
      <form aria-label="Notifications" ref={notificationsListeners}>
        {channels.map((channel) => (
          <Toggle
            key={channel}
            label={channel}
            onInput={(event) => input(channel, event)}
            ref={(element) => listen(element, "change", (event) => change(channel, event))}
          />
        ))}
        <Toggle label="Muted" onClick={(event) => event.preventDefault()} ref={toggleListeners} />
      </form>
      <Check
        label="Agree"
        onToggled={() => record(`agree toggled, ref on ${agree.current?.localName}`)}
        onInput={(event) => input("agree", event)}
        ref={agreeListeners}
      />
      <div role="radiogroup" aria-label="Size">
        {sizes.map((size) => (
          <Choice
            key={size}
            value={size}
            onPick={(value) => record(`pick ${value}`)}
            ref={choiceListeners}
          />
        ))}
      </div>
      <ol aria-label="Log">
        {log.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </section>
  );
}
