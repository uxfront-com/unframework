import Field from "./Field";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  sync$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"form">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const secret = useSignal("");
  const type = useSignal<"password" | "text">("password");

  const toggle = $(() => {
    type.value = type.value === "password" ? "text" : "password";
  });

  return (
    <form aria-label="Sign in" class={className} style={style} {...attributes}>
      <Field
        label="Password"
        type={type.value}
        value={secret.value}
        onValueChange$={(value) => (secret.value = value)}
      />
      <button
        type="button"
        preventdefault:mousedown
        onMouseDown$={sync$((event: MouseEvent) => {
          event.preventDefault();
        })}
        onClick$={toggle}
      >
        {type.value === "password" ? "Show password" : "Hide password"}
      </button>
      <output>{secret.value}</output>
    </form>
  );
});
