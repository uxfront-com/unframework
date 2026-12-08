import Field from "./Field";
import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";

function keepFocus(event: MouseEvent) {
  event.preventDefault();
}

export default function Login(
  props: Omit<ComponentProps<"form">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [secret, setSecret] = createState("");
  const [type, setType] = createState<"password" | "text">("password");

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
