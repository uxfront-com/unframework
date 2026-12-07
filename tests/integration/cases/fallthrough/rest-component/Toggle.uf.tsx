import { defineOptions } from "@uxfront/unframework";

import ControlBase from "./ControlBase.uf.tsx";
import ShellBase from "./ShellBase.uf.tsx";

// Spreads its props' rest on the control, a child component, which takes it on its <input>. The
// shell, its root, keeps a consumer's class and style.
export default function Toggle({ size, label, ...rest }: { size: "sm" | "lg"; label: string }) {
  defineOptions({ inheritAttrs: false });
  return (
    <ShellBase class={`toggle toggle-${size}`}>
      <ControlBase class="toggle-field" {...rest} />
      <span>{label}</span>
    </ShellBase>
  );
}
