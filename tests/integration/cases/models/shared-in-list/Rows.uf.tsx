import { ref } from "@uxfront/unframework";

export default function Rows() {
  const many = ref(1);
  const rows = ["a", "b"];
  return (
    <section aria-label="Rows">
      {rows.map((row) => (
        <input key={row} type="number" aria-label={`Many ${row}`} v-model={many.value} />
      ))}
    </section>
  );
}
