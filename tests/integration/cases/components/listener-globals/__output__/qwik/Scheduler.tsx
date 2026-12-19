import Saver from "./Saver";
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

  return (
    <section aria-label="Scheduler" class={className} style={style} {...attributes}>
      <Saver
        label="Later"
        onSave$={(label) => setTimeout(async () => await record(`timer ${label}`), 0)}
      />
      <Saver
        label="Soon"
        onSave$={async (label) => {
          await record(`now ${label}`);
          requestAnimationFrame(async () => await record(`frame ${label}`));
        }}
      />
      <Saver
        label="Native"
        onClick$={() => setTimeout(async () => await record("timer click"), 0)}
      />
      <Saver label="Plain" onSave$={(label) => record(`plain ${label}`)} />
      <ol aria-label="Log">
        {log.value.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </section>
  );
});
