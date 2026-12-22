import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface WrittenFrameEvents {
	onEdited?: () => void;
}

export interface WrittenFrameSlots {
	children?: JSX.Element;
}

export function WrittenFrame(
	props: WrittenFrameEvents &
		WrittenFrameSlots &
		Omit<ComponentProps<"div">, "children" | "class" | "style" | "onInput"> & {
			class?: string;
			style?: JSX.CSSProperties;
			onInput?: Extract<ComponentProps<"div">["onInput"], (event: never) => void>;
		},
) {
	const others = omit(props, "onEdited", "children", "onInput");

	return (
		<div
			onInput={(event) => {
				props.onEdited?.();
				props.onInput?.(event);
			}}
			{...others}
		>
			{props.children}
		</div>
	);
}
