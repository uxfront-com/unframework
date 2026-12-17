import { modelText } from "./_unframework/modelText";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  component$,
  useSignal,
} from "@qwik.dev/core";

export interface FiltersEvents {
  onHeard$?: QRL<(line: string) => void>;
}

export default component$<
  FiltersEvents &
    Omit<PropsOf<"fieldset">, "onHeard$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ onHeard$, class: className, style, ...attributes }) => {
  const muted = useSignal(false);
  const query = useSignal("");
  const alias = useSignal("");

  const currentMuted = muted.value;
  const currentQuery = query.value;
  const currentAlias = alias.value;
  const aliasInput = useSignal<HTMLInputElement>();

  return (
    <fieldset class={className} style={style} {...attributes}>
      <legend>Filters</legend>
      <label>
        <input
          type="checkbox"
          checked={currentMuted}
          onChange$={[
            $((_, element) => (muted.value = element.checked)),
            $((_: Event, element: Element) => {
              onHeard$?.(`muted ${muted.value}`);
              if (!onceChange.has(element)) {
                onceChange.add(element);
                onHeard$?.(`first muted ${muted.value}`);
              }
            }),
          ]}
        />
        Muted
      </label>
      <label>
        Query
        <input
          type="text"
          onInput$={[
            $((_, element) => (query.value = element.value)),
            $((_: Event, element: Element) => {
              if (!onceInput.has(element)) {
                onceInput.add(element);
                onHeard$?.(`first query ${query.value}`);
              }
              onHeard$?.(`query ${query.value}`);
            }),
          ]}
          value={currentQuery}
        />
      </label>
      <label>
        Alias
        <input
          type="text"
          ref={aliasInput}
          value={modelText.shown(aliasInput.value, currentAlias, { trim: true })}
          onInput$={[
            $((_, element) => (alias.value = modelText.read(element, { trim: true }))),
            $((_: Event, element: Element) => {
              if (onceInput_1.has(element)) return;
              onceInput_1.add(element);
              onHeard$?.(`first alias ${alias.value}`);
            }),
          ]}
        />
      </label>
      <p>
        {String(muted.value)}, {query.value}, {alias.value}
      </p>
    </fieldset>
  );
});

// The elements each `once` listener ran for: Qwik's listeners have no `once` option.
const onceChange = new WeakSet<Element>();
const onceInput = new WeakSet<Element>();
const onceInput_1 = new WeakSet<Element>();
