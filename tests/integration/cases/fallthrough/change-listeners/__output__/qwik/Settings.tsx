import Check from "./Check";
import Choice from "./Choice";
import Toggle from "./Toggle";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  sync$,
  useSignal,
} from "@qwik.dev/core";

const channels = ["email", "sms"];
const sizes = ["S", "M"];

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const log = useSignal<string[]>([]);

  const record = $((line: string) => {
    log.value = [...log.value, line];
  });

  const input = $(async (name: string, event: Event, element: Element) => {
    await record(`${name}: input on ${(element as Element).localName}`);
  });

  return (
    <section aria-label="Settings" class={className} style={style} {...attributes}>
      <form aria-label="Notifications" onChange$={() => record("form change")}>
        {channels.map((channel) => (
          <Toggle
            key={channel}
            label={channel}
            onInput$={(event, element) => input(channel, event, element)}
            onChange$={(_, element) => {
              const target = element as HTMLInputElement;
              {
                const line: string = `${channel}: change on ${target.localName} checked=${target.checked}`;
                log.value = [...log.value, line];
              }
            }}
          />
        ))}
        <Toggle
          label="Muted"
          onClick$={sync$((event: PointerEvent) => {
            event.preventDefault();
          })}
          onChange$={(_, element) => {
            const target = element as HTMLInputElement;
            {
              const line: string = `${"muted"}: change on ${target.localName} checked=${target.checked}`;
              log.value = [...log.value, line];
            }
          }}
        />
        <Check
          label="Agree"
          onInput$={(event, element) => input("agree", event, element)}
          onChange$={(_, element) => {
            const target = element as HTMLInputElement;
            {
              const line: string = `${"agree"}: change on ${target.localName} checked=${target.checked}`;
              log.value = [...log.value, line];
            }
          }}
        />
        <div role="radiogroup" aria-label="Size">
          {sizes.map((size) => (
            <Choice
              key={size}
              value={size}
              onPick$={(value) => record(`pick ${value}`)}
              onChange$={(_, element) => {
                const target = element as HTMLInputElement;
                {
                  const line: string = `${"size"}: change on ${target.localName} checked=${target.checked}`;
                  log.value = [...log.value, line];
                }
              }}
            />
          ))}
        </div>
      </form>
      <ol aria-label="Log">
        {log.value.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </section>
  );
});
