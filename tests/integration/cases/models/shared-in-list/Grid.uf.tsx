import { ref } from "@uxfront/unframework";

// A list in a list, whose rows move, go and come back.
export default function Grid() {
  const size = ref<number | string>(1);
  const rows = ref(["a", "b"]);
  const columns = ["1", "2"];
  return (
    <section aria-label="Grid">
      {rows.value.map((row) => (
        <p key={row}>
          {columns.map((column) => (
            <input key={column} type="number" aria-label={`${row}${column}`} v-model={size.value} />
          ))}
        </p>
      ))}
      <button type="button" onClick={() => (rows.value = [...rows.value].reverse())}>
        Reverse
      </button>
      <button type="button" onClick={() => (rows.value = ["b"])}>
        Drop
      </button>
      <button type="button" onClick={() => (rows.value = ["a", "b"])}>
        Restore
      </button>
      <output>[{size.value}]</output>
    </section>
  );
}
