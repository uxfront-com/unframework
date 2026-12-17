import OneRowSlot from "./OneRowSlot";
import TwiceSlot from "./TwiceSlot";
import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type OwnedAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Owned({ className, style, ...attributes }: OwnedAttributes) {
  const [one, setOne] = useState<number | string>(1);
  const [both, setBoth] = useState<number | string>(1);
  const [story, setStory] = useState("");
  const oneField = useRef<HTMLInputElement>(null);
  const bothField = useRef<HTMLInputElement>(null);
  const storyField = useRef<HTMLTextAreaElement>(null);
  const [held, setHeld] = useState("");
  const heldRef = useRef(held);

  function check() {
    heldRef.current = [bothField.current?.tagName, storyField.current?.tagName].join(" ");
    setHeld(heldRef.current);
  }

  const [storyFieldCaret] = useState(() => (element: HTMLTextAreaElement | null) => {
    storyField.current = element;
    if (element) {
      const text = element.value;
      element.value = "";
      element.value = text;
    }
    return () => {
      storyField.current = null;
    };
  });

  const oneField_1 = useModelText(one, setOne, { number: true });
  const bothField_1 = useModelText(both, setBoth, { number: true });
  const storyField_1 = useModelText(story, setStory, { trim: true });

  return (
    <section aria-label="Owned" className={className} style={style} {...attributes}>
      <OneRowSlot label="Row">
        <input type="number" aria-label="One" ref={oneField} {...oneField_1} />
      </OneRowSlot>
      <TwiceSlot label="Twice">
        <input type="number" aria-label="Both" ref={bothField} {...bothField_1} />
      </TwiceSlot>
      <TwiceSlot label="Pages">
        <textarea aria-label="Story" ref={storyFieldCaret} {...storyField_1} />
      </TwiceSlot>
      <button type="button" onClick={() => oneField.current?.focus()}>
        Focus
      </button>
      <button type="button" onClick={check}>
        Check
      </button>
      <output>
        [{one}] [{both}] [{story}] {held}
      </output>
    </section>
  );
}
