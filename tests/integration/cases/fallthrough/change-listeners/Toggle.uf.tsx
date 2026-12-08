// A checkbox as the root: what a consumer passes lands on it, and a ref on it holds it.
export default function Toggle({ label }: { label: string }) {
  return <input type="checkbox" class="toggle" aria-label={label} />;
}
