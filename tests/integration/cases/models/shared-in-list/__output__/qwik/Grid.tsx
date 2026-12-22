import { modelCopies } from "./_unframework/modelCopies";
import { modelText } from "./_unframework/modelText";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useConstant,
  useSignal,
} from "@qwik.dev/core";

const columns = ["1", "2"];

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const size = useSignal<number | string>(1);
  const rows = useSignal(["a", "b"]);

  const currentSize = size.value;
  const sizeCopies = useConstant((): Set<HTMLInputElement> => new Set());

  return (
    <section aria-label="Grid" class={className} style={style} {...attributes}>
      {rows.value.map((row) => (
        <p key={row}>
          {columns.map((column) => (
            <input
              key={column}
              type="number"
              aria-label={`${row}${column}`}
              ref={(element) => modelCopies.show(sizeCopies, element, currentSize)}
              value={modelCopies.shown(sizeCopies, currentSize, { number: true })}
              onInput$={(_, element) => (size.value = modelText.read(element, { number: true }))}
            />
          ))}
        </p>
      ))}
      <button type="button" onClick$={() => (rows.value = [...rows.value].reverse())}>
        Reverse
      </button>
      <button type="button" onClick$={() => (rows.value = ["b"])}>
        Drop
      </button>
      <button type="button" onClick$={() => (rows.value = ["a", "b"])}>
        Restore
      </button>
      <output>[{size.value}]</output>
    </section>
  );
});
