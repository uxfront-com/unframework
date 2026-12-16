import { defineModel } from "@uxfront/unframework";

// A root with no listener of its own: a consumer's still runs after the write.
export default function Handle() {
  const handle = defineModel<string>("handle", { default: "" });
  return <input type="text" aria-label="Handle" v-model_trim={handle.value} />;
}
