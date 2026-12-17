import { defineOptions } from "@uxfront/unframework";

export default function Panel({ label, ...rest }: { label: string }) {
  defineOptions({ inheritAttrs: false });
  return (
    <div popover="auto" {...rest}>
      {label}
    </div>
  );
}
