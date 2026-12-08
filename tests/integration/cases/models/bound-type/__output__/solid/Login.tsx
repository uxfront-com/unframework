import Field from "./Field";
import { type ComponentProps, type JSX, createSignal } from "solid-js";

function keepFocus(event: MouseEvent) {
  event.preventDefault();
}

export default function Login(
  props: Omit<ComponentProps<"form">, "style"> & { style?: JSX.CSSProperties },
) {
  const [secret, setSecret] = createSignal("");
  const [type, setType] = createSignal<"password" | "text">("password");

  function toggle() {
    setType(type() === "password" ? "text" : "password");
  }

  return (
    <form aria-label="Sign in" {...props}>
      <Field label="Password" type={type()} value={secret()} onValueChange={setSecret} />
      <button type="button" onMouseDown={keepFocus} onClick={toggle}>
        {type() === "password" ? "Show password" : "Hide password"}
      </button>
      <output>{secret()}</output>
    </form>
  );
}
