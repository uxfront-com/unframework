import { ref, useTemplateRef } from "@uxfront/unframework";

import Field from "./Field.uf.tsx";
import Minimal from "./Minimal.uf.tsx";
import PrimaryToggle from "./PrimaryToggle.uf.tsx";
import Toggle from "./Toggle.uf.tsx";

export default function Settings() {
  const focuses = ref(0);
  const minimal = useTemplateRef<HTMLInputElement>();
  const toggle = useTemplateRef<HTMLInputElement>();
  const primary = useTemplateRef<HTMLInputElement>();
  return (
    <form aria-label="Settings">
      <p id="settings-hint">Applies at once.</p>
      <Minimal
        ref={minimal}
        size="sm"
        id="minimal"
        aria-label="Minimal"
        aria-describedby="settings-hint"
        data-test="minimal"
        class="wide"
        style="margin-top: 4px"
        onFocus={() => focuses.value++}
      />
      <Toggle
        ref={toggle}
        size="sm"
        label="Toggle"
        id="toggle"
        aria-describedby="settings-hint"
        data-test="toggle"
        class="wide"
        style="margin-top: 4px"
        onFocus={() => focuses.value++}
      />
      <PrimaryToggle
        ref={primary}
        label="Primary"
        id="primary"
        aria-describedby="settings-hint"
        data-test="primary"
        class="wide"
        style="margin-top: 4px"
        onFocus={() => focuses.value++}
      />
      <Field
        label="Name"
        id="name"
        aria-describedby="settings-hint"
        data-test="name"
        class="wide"
        style="margin-top: 4px"
        onFocus={() => focuses.value++}
      />
      <p>Focuses: {focuses.value}</p>
      <button type="button" onClick={() => minimal.value?.focus()}>
        Focus minimal
      </button>
      <button type="button" onClick={() => toggle.value?.focus()}>
        Focus toggle
      </button>
      <button type="button" onClick={() => primary.value?.focus()}>
        Focus primary
      </button>
    </form>
  );
}
