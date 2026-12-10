import { scopeAttributes } from "./_unframework/scopeAttributes";

export default function Whisper({ show, ...attributes }: { show: boolean }) {
  return <>{show ? <p {...scopeAttributes(attributes)}>Child on</p> : null}</>;
}
