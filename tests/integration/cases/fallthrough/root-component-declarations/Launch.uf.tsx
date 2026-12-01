import Primary from "./Primary.uf.tsx";

// Its root is Primary, whose root is Base: a chain of two root components.
export default function Launch({ text }: { text: string }) {
  return <Primary text={text} />;
}
