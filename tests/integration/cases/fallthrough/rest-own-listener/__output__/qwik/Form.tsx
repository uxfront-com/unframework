import Box from "./Box";
import Check from "./Check";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const log = useSignal<string[]>([]);

  const record = $((line: string) => {
    log.value = [...log.value, line];
  });

  const change = $(async (name: string, event: Event, element: Element) => {
    const target = element as HTMLInputElement;
    await record(`${name}: change on ${target.localName} checked=${target.checked}`);
  });

  return (
    <section aria-label="Form" class={className} style={style} {...attributes}>
      <Check
        label="Agree"
        title="Agree to the terms"
        onToggled$={() => record("agree: toggled")}
        onChange$={(event, element) => change("agree", event, element)}
      />
      <Box
        label="Subscribe"
        title="Subscribe to the newsletter"
        onToggled$={() => record("subscribe: toggled")}
        onChange$={(event, element) => change("subscribe", event, element)}
      />
      <ol aria-label="Log">
        {log.value.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </section>
  );
});
