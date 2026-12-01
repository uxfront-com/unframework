import Launch from "./Launch";
import Primary from "./Primary";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type ToolbarAttributes = Omit<ComponentPropsWithRef<"div">, "children">;

export default function Toolbar({ className, style, ...attributes }: ToolbarAttributes) {
  const [one, setOne] = useState("ready");
  const oneRef = useRef(one);
  const [two, setTwo] = useState("ready");
  const twoRef = useRef(two);
  const [got, setGot] = useState(0);
  const gotRef = useRef(got);

  function reset() {
    oneRef.current = "reset";
    setOne(oneRef.current);
    twoRef.current = "reset";
    setTwo(twoRef.current);
  }

  return (
    <div role="toolbar" aria-label="Actions" className={className} style={style} {...attributes}>
      <Primary
        text="One"
        tone="loud"
        value={one}
        onValueChange={(value) => {
          oneRef.current = value;
          setOne(oneRef.current);
        }}
        onClick={(count) => {
          gotRef.current = count;
          setGot(gotRef.current);
        }}
      />
      <Launch
        text="Two"
        tone="loud"
        value={two}
        onValueChange={(value) => {
          twoRef.current = value;
          setTwo(twoRef.current);
        }}
        onClick={(count) => {
          gotRef.current = count + 1;
          setGot(gotRef.current);
        }}
      />
      <Primary text="Three" />
      <p>
        Got {got}, one {one}, two {two}
      </p>
      <button type="button" onClick={reset}>
        Reset
      </button>
    </div>
  );
}
