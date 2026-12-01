import Base from "./Base.uf.tsx";

// Its root is Base: Base's own props, model and event pass on to it.
export default function Primary({ text }: { text: string }) {
  return <Base text={text} />;
}
