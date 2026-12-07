import Field from "./Field";
import Minimal from "./Minimal";
import PrimaryToggle from "./PrimaryToggle";
import Toggle from "./Toggle";
import { type ComponentProps, type JSX, createSignal, onCleanup } from "solid-js";

export default function Settings(
  props: Omit<ComponentProps<"form">, "style"> & { style?: JSX.CSSProperties },
) {
  const [focuses, setFocuses] = createSignal(0);
  let minimal: HTMLInputElement | null = null;
  let toggle: HTMLInputElement | null = null;
  let primary: HTMLInputElement | null = null;

  return (
    <form aria-label="Settings" {...props}>
      <p id="settings-hint">Applies at once.</p>
      <Minimal
        ref={(element) => {
          minimal = element;
          onCleanup(() => {
            minimal = null;
          });
        }}
        size="sm"
        id="minimal"
        aria-label="Minimal"
        aria-describedby="settings-hint"
        data-test="minimal"
        class="wide"
        style={{ "margin-top": "4px" }}
        onFocus={() => setFocuses(focuses() + 1)}
      />
      <Toggle
        ref={(element) => {
          toggle = element;
          onCleanup(() => {
            toggle = null;
          });
        }}
        size="sm"
        label="Toggle"
        id="toggle"
        aria-describedby="settings-hint"
        data-test="toggle"
        class="wide"
        style={{ "margin-top": "4px" }}
        onFocus={() => setFocuses(focuses() + 1)}
      />
      <PrimaryToggle
        ref={(element) => {
          primary = element;
          onCleanup(() => {
            primary = null;
          });
        }}
        label="Primary"
        id="primary"
        aria-describedby="settings-hint"
        data-test="primary"
        class="wide"
        style={{ "margin-top": "4px" }}
        onFocus={() => setFocuses(focuses() + 1)}
      />
      <Field
        label="Name"
        id="name"
        aria-describedby="settings-hint"
        data-test="name"
        class="wide"
        style={{ "margin-top": "4px" }}
        onFocus={() => setFocuses(focuses() + 1)}
      />
      <p>Focuses: {focuses()}</p>
      <button type="button" onClick={() => minimal?.focus()}>
        Focus minimal
      </button>
      <button type="button" onClick={() => toggle?.focus()}>
        Focus toggle
      </button>
      <button type="button" onClick={() => primary?.focus()}>
        Focus primary
      </button>
    </form>
  );
}
