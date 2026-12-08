import { ref, useTemplateRef } from "@uxfront/unframework";

import Check from "./Check.uf.tsx";
import Choice from "./Choice.uf.tsx";
import Toggle from "./Toggle.uf.tsx";

export default function Settings() {
  const channels = ["email", "sms"];
  const sizes = ["S", "M"];
  const log = ref<string[]>([]);
  const agree = useTemplateRef<HTMLInputElement>();

  function record(line: string) {
    log.value = [...log.value, line];
  }

  function input(name: string, event: Event) {
    record(`${name}: input on ${(event.currentTarget as Element).localName}`);
  }

  function change(name: string, event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    record(`${name}: change on ${target.localName} checked=${target.checked}`);
  }

  // Only the toggles sit in the form: where the component listens to `change` itself, as `Check`'s
  // model and `Choice` do, Qwik runs the form's listener before the consumer's.
  return (
    <section aria-label="Settings">
      <form aria-label="Notifications" onChange={() => record("form change")}>
        {channels.map((channel) => (
          <Toggle
            key={channel}
            label={channel}
            onInput={(event) => input(channel, event)}
            onChange={(event) => change(channel, event)}
          />
        ))}
        <Toggle
          label="Muted"
          onClick={(event) => event.preventDefault()}
          onChange={(event) => change("muted", event)}
        />
      </form>
      <Check
        ref={agree}
        label="Agree"
        onToggled={() => record(`agree toggled, ref on ${agree.value?.localName}`)}
        onInput={(event) => input("agree", event)}
        onChange={(event) => change("agree", event)}
      />
      <div role="radiogroup" aria-label="Size">
        {sizes.map((size) => (
          <Choice
            key={size}
            value={size}
            onPick={(value) => record(`pick ${value}`)}
            onChange={(event) => change("size", event)}
          />
        ))}
      </div>
      <ol aria-label="Log">
        {log.value.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </section>
  );
}
