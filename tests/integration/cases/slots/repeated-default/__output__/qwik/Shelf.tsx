import EachAction from "./EachAction";
import FadeFace from "./FadeFace";
import FramedNote from "./FramedNote";
import OnceAction from "./OnceAction";
import RowList from "./RowList";
import TagList from "./TagList";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const bold = useSignal(true);

  return (
    <section class={["shelf", className]} style={style} {...attributes}>
      <RowList
        label="Produce"
        items={["Apples", "Pears", "Plums"]}
        default$={() => <em>fresh</em>}
      />
      <FramedNote title="Release notes" default$={() => <strong>Draft</strong>} />
      <TagList
        ordered={true}
        label="Ranked"
        items={["gold", "silver"]}
        default$={() => <span>Medal</span>}
      />
      <TagList
        ordered={false}
        label="Unranked"
        items={["red", "blue"]}
        default$={() => <span>Colour</span>}
      />
      <OnceAction href="#once" label="Once" default$={() => "Open once"} />
      <OnceAction label="Single" default$={() => "Press once"} />
      <EachAction href="#each" items={["one", "two"]} default$={() => "Open each"} />
      <EachAction items={["three", "four"]} default$={() => "Press each"} />
      <FadeFace bold={bold.value} default$={() => "Face"} />
      <button type="button" onClick$={() => (bold.value = !bold.value)}>
        Swap face
      </button>
    </section>
  );
});
