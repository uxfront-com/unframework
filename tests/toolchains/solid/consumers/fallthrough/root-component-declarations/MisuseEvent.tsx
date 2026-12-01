import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/solid/Primary";

function track(count: string): void {
	void count;
}

export function MisuseEvent() {
	// @uf-expect TS2322 Base.event:click
	return <Primary text="One" onClick={track} />;
}
