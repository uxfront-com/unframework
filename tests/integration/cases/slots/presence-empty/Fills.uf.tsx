import { computed, ref } from "@uxfront/unframework";

import Captioned from "./Captioned.uf.tsx";
import Whisper from "./Whisper.uf.tsx";
import Memo from "./Memo.uf.tsx";
import Relay from "./Relay.uf.tsx";
import Titled from "./Titled.uf.tsx";

export default function Fills() {
  const on = ref(false);
  const items = computed(() => (on.value ? ["List on"] : []));
  return (
    <div class="fills">
      <Memo label="None" />
      <Memo label="Space"> </Memo>
      <Memo label="Null">{null}</Memo>
      <Memo label="Undefined">{undefined}</Memo>
      <Memo label="Fragment">
        <></>
      </Memo>
      <Memo label="Returns null">{{ default: () => null }}</Memo>
      <Memo label="Ternary">{on.value ? <p>Ternary on</p> : null}</Memo>
      <Memo label="And">{on.value && <p>And on</p>}</Memo>
      <Memo label="Text">{on.value ? "Text on" : ""}</Memo>
      <Memo label="List">
        {items.value.map((item) => (
          <p key={item}>{item}</p>
        ))}
      </Memo>
      <Memo label="Child">
        <Whisper show={on.value} />
      </Memo>
      <Relay label="Relay filled">
        <p>Relayed body</p>
      </Relay>
      <Relay label="Relay empty" />
      <Titled label="Titled filled">
        <h3>Relayed title</h3>
      </Titled>
      <Titled label="Titled empty" />
      <Captioned label="Captioned filled">{{ caption: () => <p>Caption</p> }}</Captioned>
      <Captioned label="Captioned empty" />
      <button type="button" onClick={() => (on.value = true)}>
        Turn on
      </button>
    </div>
  );
}
