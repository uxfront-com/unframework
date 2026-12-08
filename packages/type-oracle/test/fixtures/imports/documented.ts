// Members with doc comments, which an adapter gives as each member's `doc`.

export interface Documented {
	/** @group Appearance */
	tone?: "info" | "quiet";
	/**
	 * Whether it is on.
	 * @group State
	 */
	on?: boolean;
	/* A block comment, which is not a doc comment. */
	count?: number;
	/** Not its doc comment: a line comment comes after it. */
	// The comment just before it.
	label: string;
	/**/
	empty?: string;
	/** A method's doc comment. */ select(value: string): void;
}
