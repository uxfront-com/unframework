import Box from "./Box";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  sync$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const agreed = useSignal(false);
  const log = useSignal<string[]>([]);

  const record = $((line: string) => {
    log.value = [...log.value, line];
  });

  const currentAgreed = agreed.value;

  return (
    <section aria-label="Order" class={className} style={style} {...attributes}>
      <form aria-label="Choices" onChange$={() => record("form change")}>
        <input
          type="checkbox"
          aria-label="A"
          checked={currentAgreed}
          onChange$={(_, element) => {
            agreed.value = element.checked;
            {
              const line: string = `a own ${agreed.value}`;
              log.value = [...log.value, line];
            }
          }}
        />
        <input
          type="checkbox"
          aria-label="B"
          onChange$={(_, element) => {
            log.value = [...log.value, "b one"];
            if (!onceChange.has(element)) {
              onceChange.add(element);
              log.value = [...log.value, "b once"];
            }
          }}
        />
        <Box
          label="C"
          onPress$={() => record("c own")}
          onClick$={sync$((event: PointerEvent) => {
            event.preventDefault();
          })}
        />
      </form>
      <ol aria-label="Log">
        {log.value.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </section>
  );
});

// The elements each `once` listener ran for: Qwik's listeners have no `once` option.
const onceChange = new WeakSet<Element>();
