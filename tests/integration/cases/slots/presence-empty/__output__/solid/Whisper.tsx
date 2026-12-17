import { scopeAttributes } from "./_unframework/scopeAttributes";
import { Show } from "solid-js";

export default function Whisper(props: { show: boolean }) {
  return (
    <>
      <Show when={props.show}>
        <p {...scopeAttributes(props)}>Child on</p>
      </Show>
    </>
  );
}
