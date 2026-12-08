export interface ChipProps {
	label: string;
	note?: string;
	/** @group Appearance */
	tone?: "loud" | "quiet";
	/**
	 * Whether the chip is on.
	 * @group State
	 */
	on?: boolean;
	/** @group Appearance */
	count?: number;
	empty?: string;
	/** @group State */
	mood?: "happy" | "sad";
}
