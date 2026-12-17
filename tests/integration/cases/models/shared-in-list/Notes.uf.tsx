import { ref } from "@uxfront/unframework";

// A list of text fields per modifier, each list on one model.
export default function Notes() {
  const title = ref("");
  const place = ref("Rome");
  const count = ref<number | string>(1);
  const story = ref("");
  const rows = ["a", "b"];
  return (
    <section aria-label="Notes">
      {rows.map((row) => (
        <p key={row}>
          <input aria-label={`Title ${row}`} v-model_trim={title.value} />
          <input aria-label={`Place ${row}`} v-model_lazy={place.value} />
          <input aria-label={`Count ${row}`} v-model_number={count.value} />
          <textarea aria-label={`Story ${row}`} v-model_trim={story.value} />
        </p>
      ))}
      <output>
        [{title.value}] [{place.value}] [{count.value}] [{story.value}]
      </output>
    </section>
  );
}
