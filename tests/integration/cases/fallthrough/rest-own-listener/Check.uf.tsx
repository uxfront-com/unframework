import { defineEmits, defineModel, defineOptions } from "@uxfront/unframework";

import CheckControl from "./CheckControl.uf.tsx";

// Turns fallthrough off and spreads its props' rest on the control, after a `change` listener and
// a `title` of its own: the consumer's listener runs after this one, and the consumer's `title`
// wins.
export default function Check({ label, ...rest }: { label: string }) {
  defineOptions({ inheritAttrs: false });
  const emit = defineEmits<{ toggled: [] }>();
  const checked = defineModel<boolean>("checked", { default: false });
  return (
    <label class="check">
      <CheckControl
        v-model:checked={checked.value}
        title="Check's own"
        onChange={() => emit("toggled")}
        {...rest}
      />
      <span>{label}</span>
    </label>
  );
}
