import { ref } from "@uxfront/unframework";

import PressBox from "./PressBox.uf.tsx";
import PressWrap from "./PressWrap.uf.tsx";

// Consumers that prevent the click of a root with a listener of its own, one through a wrapper.
export default function PreventedClicks() {
	const name = ref("one");
	const lines = ref("");
	function record(line: string) {
		lines.value = `${lines.value}${line},`;
	}
	return (
		<div>
			<div
				role="toolbar"
				aria-label="Boxes"
				tabindex="-1"
				onKeydown={() => {}}
				onClick={() => record("around")}
			>
				<PressBox
					label={`Box ${name.value}`}
					onPress={(prevented) => record(`box ${prevented}`)}
					onClick={(event) => {
						event.preventDefault();
						record("consumer");
					}}
				/>
				<PressWrap
					label={`Wrapped ${name.value}`}
					onHeard={(line) => record(line)}
					onClick={(event) => {
						event.preventDefault();
						record("consumer");
					}}
				/>
				<PressWrap label="Plain" onHeard={(line) => record(line)} />
			</div>
			<button
				type="button"
				onClick={() => {
					name.value = "two";
					lines.value = "";
				}}
			>
				Rename
			</button>
			<p role="status">{lines.value}</p>
		</div>
	);
}
