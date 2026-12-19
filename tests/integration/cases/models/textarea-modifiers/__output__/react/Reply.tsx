import { listen } from "./_unframework/listen";
import { useModelDraft } from "./_unframework/useModelDraft";
import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

export type ReplyAttributes = Omit<ComponentPropsWithRef<"form">, "children">;

export default function Reply({ className, style, ...attributes }: ReplyAttributes) {
  const [message, setMessage] = useState("Thanks, see you soon");
  const [signature, setSignature] = useState("Ada");
  const [signatureField, setSignatureDraft] = useModelDraft(signature);

  const [signatureListeners] = useState(() => (element: HTMLTextAreaElement | null) => {
    if (element) {
      const text = element.value;
      element.value = "";
      element.value = text;
    }
    const stop = listen(element, "change", (event) => {
      setSignature((event.currentTarget as HTMLTextAreaElement).value);
      setSignatureDraft(null);
    });
    return () => {
      stop();
    };
  });

  const [messageCaret] = useState(() => (element: HTMLTextAreaElement | null) => {
    if (element) {
      const text = element.value;
      element.value = "";
      element.value = text;
    }
  });

  const messageField = useModelText(message, setMessage, { trim: true });

  return (
    <form aria-label="Reply" className={className} style={style} {...attributes}>
      <textarea aria-label="Message" {...messageField} ref={messageCaret} />
      <textarea aria-label="Signature" {...signatureField} ref={signatureListeners} />
      <output>
        [{message}] from {signature}
      </output>
    </form>
  );
}
