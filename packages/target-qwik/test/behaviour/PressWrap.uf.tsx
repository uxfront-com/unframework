import { defineEmits } from "@uxfront/unframework";

import PressBox from "./PressBox.uf.tsx";

// Its root is a component: its own listeners and its consumer's go on to that one's root.
export default function PressWrap({ label }: { label: string }) {
	const emit = defineEmits<{ heard: [line: string] }>();
	return (
		<PressBox
			label={label}
			onPress={(prevented) => emit("heard", `box ${prevented}`)}
			onClick={() => emit("heard", "wrap")}
		/>
	);
}
