import Toggle from "./Toggle.uf.tsx";

// Its root is Toggle: what a consumer passes falls through to Toggle, which places it.
export default function PrimaryToggle({ label }: { label: string }) {
  return <Toggle size="lg" label={label} class="primary" />;
}
