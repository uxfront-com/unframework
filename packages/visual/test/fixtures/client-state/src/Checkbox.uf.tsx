import { onMounted, useTemplateRef } from "@uxfront/unframework";

/** A checkbox that turns mixed once it mounts: `indeterminate` is a property with no attribute. */
export default function Checkbox() {
	const box = useTemplateRef<HTMLInputElement>();

	onMounted(() => {
		if (box.value) {
			box.value.indeterminate = true;
		}
	});

	return <input ref={box} type="checkbox" aria-label="Select all" />;
}
