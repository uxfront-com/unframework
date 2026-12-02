import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/solid/Accent";

function track(count: string): void {
	void count;
}

export function MisuseEvent() {
	// @uf-expect TS2322 Base.event:click
	return <Accent text="Four" onClick={track} />;
}
