export interface BadgeOptions {
	color?: "neutral" | "error";
	size?: "xs" | "sm";
	pill?: boolean;
}

export interface BadgeProps extends Pick<BadgeOptions, "color" | "size"> {
	label: string;
}
