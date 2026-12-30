import Badge from "../src/Badge.uf.tsx";
import Flag from "../src/Flag.uf.tsx";

/**
 * Two flags that warn, under a note. Each control `@controls` names starts at the value set here.
 *
 * @controls Flag.tone Flag.size Badge.text
 */
export default function Warnings() {
	return (
		<div>
			<Flag label="first" tone="warn" size={3} on={true} />
			<Flag label="second" tone={"warn"} size={3} />
			<Badge text="note" tone="error" />
		</div>
	);
}
