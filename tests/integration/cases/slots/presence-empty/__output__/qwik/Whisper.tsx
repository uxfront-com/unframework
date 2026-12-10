import { scopeAttributes } from "./_unframework/scopeAttributes";
import { component$ } from "@qwik.dev/core";

export default component$<{ show: boolean }>(({ show, ...attributes }) => {
  return <>{show ? <p {...scopeAttributes(attributes)}>Child on</p> : null}</>;
});
