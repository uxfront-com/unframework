import { defineOptions } from "@uxfront/unframework";

import ControlBase from "./ControlBase.uf.tsx";
import ShellBase from "./ShellBase.uf.tsx";

// Turns fallthrough off and spreads its props' rest on a child component, the control: what a
// consumer passes lands on the control's <input>, and its class and style on the shell.
export default function Minimal({ size, ...rest }: { size: "sm" | "lg" }) {
  defineOptions({ inheritAttrs: false });
  return (
    <ShellBase class={`minimal minimal-${size}`}>
      <ControlBase {...rest} />
    </ShellBase>
  );
}
