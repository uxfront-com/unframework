import Card from "./Card.uf.tsx";

export default function Shelf({ filled }: { filled: boolean }) {
  return (
    <section class="shelf">
      {filled ? (
        <Card label="Filled">{{ default: () => <>Own text</>, hint: () => <>Own hint</> }}</Card>
      ) : (
        <Card label="Empty" />
      )}
    </section>
  );
}
