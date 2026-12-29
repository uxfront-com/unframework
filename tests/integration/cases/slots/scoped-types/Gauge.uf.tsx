import { computed, defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

// A child whose scoped slot's props have types an expression alone doesn't have: template
// literals, a tuple and a union of strings.
export default function Gauge() {
  const slots = defineSlots<{
    reading?(props: {
      size: `${number}px`;
      path: `/users/${string}`;
      pair: [string, number];
      level: "low" | "high";
    }): Element;
    unit?(props: { size: `${number}px`; count: number }): Element;
  }>();
  const width = ref(10);
  const user = ref("x");
  const doubled = computed(() => width.value * 2);

  return (
    <div class="gauge">
      <p>
        {slots.reading?.({
          size: `${width.value}px`,
          path: `/users/${user.value}`,
          pair: [user.value, width.value],
          level: width.value > 10 ? "high" : "low",
        })}
      </p>
      <p>
        {slots.unit?.({ size: width.value > 10 ? `${width.value}px` : "0px", count: doubled.value })}
      </p>
      <button type="button" onClick={() => (width.value = 20)}>
        Grow
      </button>
    </div>
  );
}
