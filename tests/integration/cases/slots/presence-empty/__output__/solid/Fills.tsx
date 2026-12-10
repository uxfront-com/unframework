import Memo from "./Memo";
import Relay from "./Relay";
import Titled from "./Titled";
import { type ComponentProps, type JSX, Show, createSignal, splitProps } from "solid-js";

export default function Fills(
  props: Omit<ComponentProps<"div">, "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["class"]);

  const [on, setOn] = createSignal(false);

  return (
    <div class={props.class ? `fills ${props.class}` : "fills"} {...others}>
      <Memo label="None" />
      <Memo label="Space" />
      <Memo label="Null" />
      <Memo label="Undefined" />
      <Memo label="Fragment" />
      <Memo label="Returns null" />
      <Memo label="Ternary">
        {[
          <Show when={on()}>
            <p>Ternary on</p>
          </Show>,
        ]}
      </Memo>
      <Memo label="And">
        {[
          <Show when={on()}>
            <p>And on</p>
          </Show>,
        ]}
      </Memo>
      <Memo label="Text">{[on() ? "Text on" : ""]}</Memo>
      <Relay label="Relay filled">
        <p>Relayed body</p>
      </Relay>
      <Relay label="Relay empty" />
      <Titled label="Titled filled">
        <h3>Relayed title</h3>
      </Titled>
      <Titled label="Titled empty" />
      <button type="button" onClick={() => setOn(true)}>
        Turn on
      </button>
    </div>
  );
}
