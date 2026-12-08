import Field from "./Field";
import { type ComponentPropsWithRef, type MouseEvent, useRef, useState } from "react";

export type LoginAttributes = Omit<ComponentPropsWithRef<"form">, "children">;

function keepFocus(event: MouseEvent) {
  event.preventDefault();
}

export default function Login({ className, style, ...attributes }: LoginAttributes) {
  const [secret, setSecret] = useState("");
  const [type, setType] = useState<"password" | "text">("password");
  const typeRef = useRef(type);

  function toggle() {
    typeRef.current = typeRef.current === "password" ? "text" : "password";
    setType(typeRef.current);
  }

  return (
    <form aria-label="Sign in" className={className} style={style} {...attributes}>
      <Field label="Password" type={type} value={secret} onValueChange={setSecret} />
      <button type="button" onMouseDown={keepFocus} onClick={toggle}>
        {type === "password" ? "Show password" : "Hide password"}
      </button>
      <output>{secret}</output>
    </form>
  );
}
