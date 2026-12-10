import Captioned from "./Captioned";
import Memo from "./Memo";
import Relay from "./Relay";
import Titled from "./Titled";
import Whisper from "./Whisper";
import { cx } from "./_unframework/cx";
import { type ComponentPropsWithRef, useMemo, useRef, useState } from "react";

export type FillsAttributes = Omit<ComponentPropsWithRef<"div">, "children">;

export default function Fills({ className, style, ...attributes }: FillsAttributes) {
  const [on, setOn] = useState(false);
  const onRef = useRef(on);
  const items = useMemo(() => (on ? ["List on"] : []), [on]);

  return (
    <div className={cx("fills", className)} style={style} {...attributes}>
      <Memo label="None" />
      <Memo label="Space" />
      <Memo label="Null" />
      <Memo label="Undefined" />
      <Memo label="Fragment" />
      <Memo label="Returns null" />
      <Memo label="Ternary">
        <>{on ? <p>Ternary on</p> : null}</>
      </Memo>
      <Memo label="And">
        <>{on ? <p>And on</p> : null}</>
      </Memo>
      <Memo label="Text">
        <>{on ? "Text on" : ""}</>
      </Memo>
      <Memo label="List">
        {items.map((item) => (
          <p key={item}>{item}</p>
        ))}
      </Memo>
      <Memo label="Child">
        <Whisper show={on} />
      </Memo>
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
      <button
        type="button"
        onClick={() => {
          onRef.current = true;
          setOn(onRef.current);
        }}
      >
        Turn on
      </button>
    </div>
  );
}
