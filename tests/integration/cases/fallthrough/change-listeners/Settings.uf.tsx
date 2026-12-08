import { ref } from "@uxfront/unframework";

import Check from "./Check.uf.tsx";
import Choice from "./Choice.uf.tsx";
import Toggle from "./Toggle.uf.tsx";

export default function Settings() {
  const channels = ["email", "sms"];
  const sizes = ["S", "M"];
  const log = ref<string[]>([]);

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

  // The radios sit outside the form: Qwik runs an ancestor's listener before a consumer's that
  // follows the component's own, which emits.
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
      </form>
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
