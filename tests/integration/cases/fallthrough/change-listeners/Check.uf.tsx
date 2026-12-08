import { defineEmits, defineModel, defineOptions } from "@uxfront/unframework";

import CheckControl from "./CheckControl.uf.tsx";

// Turns fallthrough off and spreads its props' rest on the control: what a consumer passes lands
// on the control's checkbox, inside the <label> root. Its own `change` listener there runs before
// the consumer's, and a consumer's `ref` holds the checkbox beside it.
export default function Check({ label, ...rest }: { label: string }) {
  defineOptions({ inheritAttrs: false });
  const checked = defineModel<boolean>("checked", { default: false });
  const emit = defineEmits<{ toggled: [] }>();
  return (
    <label class="check">
      <CheckControl v-model:checked={checked.value} onChange={() => emit("toggled")} {...rest} />
      <span>{label}</span>
    </label>
  );
}
