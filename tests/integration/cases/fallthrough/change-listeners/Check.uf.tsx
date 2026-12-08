import { defineModel, defineOptions } from "@uxfront/unframework";

import CheckControl from "./CheckControl.uf.tsx";

// Turns fallthrough off and spreads its props' rest on the control: what a consumer passes lands
// on the control's checkbox, inside the <label> root.
export default function Check({ label, ...rest }: { label: string }) {
  defineOptions({ inheritAttrs: false });
  const checked = defineModel<boolean>("checked", { default: false });
  return (
    <label class="check">
      <CheckControl v-model:checked={checked.value} {...rest} />
      <span>{label}</span>
    </label>
  );
}
