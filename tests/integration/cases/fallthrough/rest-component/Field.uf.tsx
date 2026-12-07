import { defineOptions } from "@uxfront/unframework";

import ShellBase from "./ShellBase.uf.tsx";

// Spreads its props' rest on an element in the shell's fill, which the shell renders once.
export default function Field({ label, ...rest }: { label: string }) {
  defineOptions({ inheritAttrs: false });
  return (
    <ShellBase>
      <span>{label}</span>
      <input {...rest} />
    </ShellBase>
  );
}
