import ShadeLabel from "./ShadeLabel.uf.tsx";
import Swatch from "./Swatch.uf.tsx";

// Two sibling providers whose awaits settle in the other order than they render in, and a child
// outside both, after them.
export default function Palette() {
  return (
    <main>
      <Swatch name="red" ticks={3}>
        <ShadeLabel place="First" />
      </Swatch>
      <Swatch name="blue" ticks={1}>
        <ShadeLabel place="Second" />
      </Swatch>
      <ShadeLabel place="Outside" />
    </main>
  );
}
