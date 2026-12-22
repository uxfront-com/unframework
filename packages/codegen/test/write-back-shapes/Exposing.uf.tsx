import { useTemplateRef } from "@uxfront/unframework";

import Clearable from "./Clearable.uf.tsx";

// Calls what a child exposes, from a listener around it.
export default function Exposing() {
	const field = useTemplateRef<{ clear(): void }>();
	return (
		<div onInput={() => field.value?.clear()}>
			<Clearable ref={field} />
		</div>
	);
}
