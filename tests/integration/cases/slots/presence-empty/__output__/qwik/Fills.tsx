import Captioned from "./Captioned";
import Memo from "./Memo";
import Relay from "./Relay";
import Titled from "./Titled";
import Whisper from "./Whisper";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useComputed$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"div">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const on = useSignal(false);
  const items = useComputed$(() => (on.value ? ["List on"] : []));

  return (
    <div class={["fills", className]} style={style} {...attributes}>
      <Memo label="None" />
      <Memo label="Space" />
      <Memo label="Null" />
      <Memo label="Undefined" />
      <Memo label="Fragment" />
      <Memo label="Returns null" />
      <Memo label="Ternary" default$={() => (on.value ? <p>Ternary on</p> : null)} />
      <Memo label="And" default$={() => (on.value ? <p>And on</p> : null)} />
      <Memo label="Text" default$={() => (on.value ? "Text on" : "")} />
      <Memo label="List" default$={() => items.value.map((item) => <p key={item}>{item}</p>)} />
      <Memo label="Child" default$={() => <Whisper show={on.value} />} />
      <Relay label="Relay filled" default$={() => <p>Relayed body</p>} />
      <Relay label="Relay empty" />
      <Titled label="Titled filled" default$={() => <h3>Relayed title</h3>} />
      <Titled label="Titled empty" />
      <Captioned label="Captioned filled" caption$={() => <p>Caption</p>} />
      <Captioned label="Captioned empty" />
      <button type="button" onClick$={() => (on.value = true)}>
        Turn on
      </button>
    </div>
  );
});
