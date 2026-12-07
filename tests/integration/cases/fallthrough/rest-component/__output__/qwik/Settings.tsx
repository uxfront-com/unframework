import Field from "./Field";
import Minimal from "./Minimal";
import PrimaryToggle from "./PrimaryToggle";
import Toggle from "./Toggle";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"form">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const focuses = useSignal(0);
  const minimal = useSignal<HTMLInputElement>();
  const toggle = useSignal<HTMLInputElement>();
  const primary = useSignal<HTMLInputElement>();

  return (
    <form aria-label="Settings" class={className} style={style} {...attributes}>
      <p id="settings-hint">Applies at once.</p>
      <Minimal
        ref={minimal}
        size="sm"
        id="minimal"
        aria-label="Minimal"
        aria-describedby="settings-hint"
        data-test="minimal"
        class={["wide"]}
        style={{ marginTop: "4px" }}
        onFocus$={() => focuses.value++}
      />
      <Toggle
        ref={toggle}
        size="sm"
        label="Toggle"
        id="toggle"
        aria-describedby="settings-hint"
        data-test="toggle"
        class={["wide"]}
        style={{ marginTop: "4px" }}
        onFocus$={() => focuses.value++}
      />
      <PrimaryToggle
        ref={primary}
        label="Primary"
        id="primary"
        aria-describedby="settings-hint"
        data-test="primary"
        class={["wide"]}
        style={{ marginTop: "4px" }}
        onFocus$={() => focuses.value++}
      />
      <Field
        label="Name"
        id="name"
        aria-describedby="settings-hint"
        data-test="name"
        class={["wide"]}
        style={{ marginTop: "4px" }}
        onFocus$={() => focuses.value++}
      />
      <p>Focuses: {focuses.value}</p>
      <button type="button" onClick$={() => minimal.value?.focus()}>
        Focus minimal
      </button>
      <button type="button" onClick$={() => toggle.value?.focus()}>
        Focus toggle
      </button>
      <button type="button" onClick$={() => primary.value?.focus()}>
        Focus primary
      </button>
    </form>
  );
});
