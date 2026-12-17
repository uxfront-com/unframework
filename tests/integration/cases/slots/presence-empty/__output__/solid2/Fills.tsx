import Captioned from "./Captioned";
import Memo from "./Memo";
import Relay from "./Relay";
import Titled from "./Titled";
import Whisper from "./Whisper";
import { KeyedFor } from "./_unframework/KeyedFor";
import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Show, omit } from "solid-js";

export default function Fills(
  props: Omit<ComponentProps<"div">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const others = omit(props, "class");

  const [on, setOn] = createState(false);
  const items = () => (on() ? ["List on"] : []);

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
      <Memo label="List">
        {[
          <KeyedFor each={items()} by={(item) => item}>
            {(item) => <p>{item.value}</p>}
          </KeyedFor>,
        ]}
      </Memo>
      <Memo label="Child">{[<Whisper show={on()} />]}</Memo>
      <Relay label="Relay filled">
        <p>Relayed body</p>
      </Relay>
      <Relay label="Relay empty" />
      <Titled label="Titled filled">
        <h3>Relayed title</h3>
      </Titled>
      <Titled label="Titled empty" />
      <Captioned label="Captioned filled" caption={<p>Caption</p>} />
      <Captioned label="Captioned empty" />
      <button type="button" onClick={() => setOn(true)}>
        Turn on
      </button>
    </div>
  );
}
