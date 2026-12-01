import Accent from "./Accent.uf.tsx";

// Its root is Accent, which sets Base's `tone` itself: a consumer's `tone` passes through Wrap,
// and without one, Accent's own value holds.
export default function Wrap({ text }: { text: string }) {
  return <Accent text={text} />;
}
