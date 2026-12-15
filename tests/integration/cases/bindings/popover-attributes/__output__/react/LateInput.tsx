import { SetupPending } from "./_unframework/SetupPending";
import { later } from "./later";
import { type ComponentPropsWithRef, Suspense, use, useState } from "react";

export type LateInputAttributes = Omit<ComponentPropsWithRef<"input">, "hint" | "children">;

async function lateInputSetup({ hint }: { hint: string }) {
  const text = await later(hint);
  return { text };
}

export default function LateInput(props: { hint: string } & LateInputAttributes) {
  const [setup] = useState(() => lateInputSetup(props));
  const [settled, setSettled] = useState(false);

  return (
    <Suspense fallback={<SetupPending setup={setup} onSettled={setSettled} />}>
      <LateInputResolved {...props} setup={setup} settled={settled} />
    </Suspense>
  );
}

function LateInputResolved({
  className,
  style,
  hint: _hint,
  setup,
  settled: _settled,
  ...attributes
}: { hint: string } & LateInputAttributes & {
    setup: ReturnType<typeof lateInputSetup>;
    settled: boolean;
  }) {
  const { text } = use(setup);

  return <input type="button" value={text} className={className} style={style} {...attributes} />;
}
