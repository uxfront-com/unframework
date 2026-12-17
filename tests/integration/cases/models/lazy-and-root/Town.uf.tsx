import { defineEmits, defineModel } from "@uxfront/unframework";

// A lazy field bound to the component's own model: its parent has the value before the listener runs.
export default function Town() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const town = defineModel<string>("town", { default: "" });
  return (
    <label>
      Town
      <input
        type="text"
        v-model_lazy={town.value}
        onChange={() => emit("heard", `town ${town.value}`)}
      />
    </label>
  );
}
