import type { ChipProps } from "./chip.ts";

export default function Chip({
	label,
	note = "Hello",
	tone = "quiet",
	on = true,
	count = -1,
	empty = "",
	mood,
}: ChipProps) {
	return (
		<span data-tone={tone} data-on={on ? "yes" : "no"} data-count={count} data-mood={mood}>
			{label}
			{note}
			{empty}
		</span>
	);
}
