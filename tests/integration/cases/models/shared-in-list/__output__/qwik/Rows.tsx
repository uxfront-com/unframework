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

const rows = ["a", "b"];

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const many = useSignal<number | string>(1);

  const currentMany = many.value;
  const manyCopies = useConstant((): Set<HTMLInputElement> => new Set());

  return (
    <section aria-label="Rows" class={className} style={style} {...attributes}>
      {rows.map((row) => (
        <input
          key={row}
          type="number"
          aria-label={`Many ${row}`}
          ref={(element) => modelCopies.show(manyCopies, element, currentMany)}
          value={modelCopies.shown(manyCopies, currentMany, { number: true })}
          onInput$={(_, element) => (many.value = modelText.read(element, { number: true }))}
        />
      ))}
    </section>
  );
});
