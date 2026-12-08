import { defineEmits, defineOptions } from "@uxfront/unframework";

// The same shape on a plain element: a `change` listener and a `title` of its own, then the props'
// rest. The checkbox is the root, so a ref on `Box` holds it and React can add a consumer's
// `change` natively (ADR-0138).
export default function Box({ label, ...rest }: { label: string }) {
  defineOptions({ inheritAttrs: false });
  const emit = defineEmits<{ toggled: [] }>();
  return (
    <input
      type="checkbox"
      class="box"
      aria-label={label}
      title="Box's own"
      onChange={() => emit("toggled")}
      {...rest}
    />
  );
}
