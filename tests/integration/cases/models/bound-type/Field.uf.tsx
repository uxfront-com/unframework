import { defineModel } from "@uxfront/unframework";

export type FieldType = "text" | "email" | "password" | "search" | "tel" | "url";

export default function Field({ label, type }: { label: string; type: FieldType }) {
  const value = defineModel<string>("value", { default: "" });
  return (
    <label>
      {label} <input type={type} v-model={value.value} />
    </label>
  );
}
