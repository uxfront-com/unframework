import type { BadgeProps } from "./types.ts";

export default function Badge({ color = "neutral", size = "sm", label }: BadgeProps) {
	return (
		<span data-color={color} data-size={size}>
			{label}
		</span>
	);
}
