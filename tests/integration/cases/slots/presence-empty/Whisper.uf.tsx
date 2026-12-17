// Renders nothing until `show` is true.
export default function Whisper({ show }: { show: boolean }) {
  return <>{show ? <p>Child on</p> : null}</>;
}
