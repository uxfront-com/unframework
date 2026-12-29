import Gauge from "./Gauge.uf.tsx";

// Fills whose reads keep the types the slot declares.
export default function Panel() {
  return (
    <section class="panel" aria-label="Panel">
      <Gauge>
        {{
          reading: ({ size, path, pair, level }) => (
            <a href={path} data-level={level}>
              {size} {pair[0]} {pair[1]}
            </a>
          ),
          unit: ({ size, count }) => (
            <b>
              {size} {count}
            </b>
          ),
        }}
      </Gauge>
    </section>
  );
}
