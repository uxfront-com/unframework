import { SetupPending } from "./_unframework/SetupPending";
import { mergeRefs } from "./_unframework/mergeRefs";
import { later } from "./later";
import {
  type ComponentPropsWithoutRef,
  type DOMAttributes,
  type Ref,
  Suspense,
  use,
  useMemo,
  useState,
} from "react";

export type LateAttributes = Omit<
  ComponentPropsWithoutRef<"a"> & ComponentPropsWithoutRef<"button">,
  "name" | "link" | "children" | keyof DOMAttributes<HTMLAnchorElement | HTMLButtonElement>
> &
  Omit<
    DOMAttributes<HTMLAnchorElement | HTMLButtonElement>,
    "children" | "dangerouslySetInnerHTML"
  > & { ref?: Ref<HTMLAnchorElement | HTMLButtonElement> };

async function lateSetup({ name }: { name: string; link?: boolean }) {
  const text = await later(name);
  return { text };
}

export default function Late(props: { name: string; link?: boolean } & LateAttributes) {
  const [setup] = useState(() => lateSetup(props));
  const [settled, setSettled] = useState(false);

  return (
    <Suspense fallback={<SetupPending setup={setup} onSettled={setSettled} />}>
      <LateResolved {...props} setup={setup} settled={settled} />
    </Suspense>
  );
}

function LateResolved({
  link,
  className,
  style,
  name: _name,
  ref,
  setup,
  settled: _settled,
  ...attributes
}: { name: string; link?: boolean } & LateAttributes & {
    setup: ReturnType<typeof lateSetup>;
    settled: boolean;
  }) {
  const { text } = use(setup);

  const rootRef = useMemo(() => mergeRefs(ref), [ref]);

  const Tag = link ? "a" : "button";

  return (
    <Tag className={className} style={style} ref={rootRef} {...attributes}>
      {text}
    </Tag>
  );
}
