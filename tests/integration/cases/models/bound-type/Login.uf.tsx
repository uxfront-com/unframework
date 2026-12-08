import { ref } from "@uxfront/unframework";

import Field from "./Field.uf.tsx";

export default function Login() {
  const secret = ref("");
  const type = ref<"password" | "text">("password");

  // A reveal button leaves the focus in the field it reveals.
  function keepFocus(event: MouseEvent) {
    event.preventDefault();
  }

  function toggle() {
    type.value = type.value === "password" ? "text" : "password";
  }

  return (
    <form aria-label="Sign in">
      <Field label="Password" type={type.value} v-model:value={secret.value} />
      <button type="button" onMousedown={keepFocus} onClick={toggle}>
        {type.value === "password" ? "Show password" : "Hide password"}
      </button>
      <output>{secret.value}</output>
    </form>
  );
}
