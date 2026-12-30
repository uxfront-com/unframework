export default function TrailButton({ page, active }: { page: number; active: "true" | "false" }) {
  return (
    <button type="button" class="trail-button" data-active={active}>
      {`Page ${page}`}
    </button>
  );
}
