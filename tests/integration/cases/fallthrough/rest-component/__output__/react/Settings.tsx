import Field from "./Field";
import Minimal from "./Minimal";
import PrimaryToggle from "./PrimaryToggle";
import Toggle from "./Toggle";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type SettingsAttributes = Omit<ComponentPropsWithRef<"form">, "children">;

export default function Settings({ className, style, ...attributes }: SettingsAttributes) {
  const [focuses, setFocuses] = useState(0);
  const focusesRef = useRef(focuses);
  const minimal = useRef<HTMLInputElement>(null);
  const toggle = useRef<HTMLInputElement>(null);
  const primary = useRef<HTMLInputElement>(null);

  return (
    <form aria-label="Settings" className={className} style={style} {...attributes}>
      <p id="settings-hint">Applies at once.</p>
      <Minimal
        ref={minimal}
        size="sm"
        className="wide"
        style={{ marginTop: "4px" }}
        id="minimal"
        aria-label="Minimal"
        aria-describedby="settings-hint"
        data-test="minimal"
        onFocus={() => {
          focusesRef.current++;
          setFocuses(focusesRef.current);
        }}
      />
      <Toggle
        ref={toggle}
        size="sm"
        label="Toggle"
        className="wide"
        style={{ marginTop: "4px" }}
        id="toggle"
        aria-describedby="settings-hint"
        data-test="toggle"
        onFocus={() => {
          focusesRef.current++;
          setFocuses(focusesRef.current);
        }}
      />
      <PrimaryToggle
        ref={primary}
        label="Primary"
        className="wide"
        style={{ marginTop: "4px" }}
        id="primary"
        aria-describedby="settings-hint"
        data-test="primary"
        onFocus={() => {
          focusesRef.current++;
          setFocuses(focusesRef.current);
        }}
      />
      <Field
        label="Name"
        className="wide"
        style={{ marginTop: "4px" }}
        id="name"
        aria-describedby="settings-hint"
        data-test="name"
        onFocus={() => {
          focusesRef.current++;
          setFocuses(focusesRef.current);
        }}
      />
      <p>Focuses: {focuses}</p>
      <button type="button" onClick={() => minimal.current?.focus()}>
        Focus minimal
      </button>
      <button type="button" onClick={() => toggle.current?.focus()}>
        Focus toggle
      </button>
      <button type="button" onClick={() => primary.current?.focus()}>
        Focus primary
      </button>
    </form>
  );
}
