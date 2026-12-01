import Accent from "./Accent";
import Wrap from "./Wrap";
import type { Tone } from "./tone";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const override = useSignal<Tone | undefined>(undefined);
  const log = useSignal("");

  return (
    <section aria-label="Panel" class={className} style={style} {...attributes}>
      <Accent
        text="Four"
        tone={override.value}
        onPressed$={() => (log.value = log.value + "pressed ")}
        onClick$={(count) => (log.value = log.value + String(count))}
      />
      <Accent text="Five" />
      <Wrap text="Six" />
      <Wrap
        text="Seven"
        tone={override.value}
        onPressed$={() => (log.value = log.value + "pressed ")}
        onClick$={(count) => (log.value = log.value + String(count))}
      />
      <button type="button" onClick$={() => (override.value = "soft")}>
        Soften
      </button>
      <p>Log: {log.value}</p>
    </section>
  );
});
