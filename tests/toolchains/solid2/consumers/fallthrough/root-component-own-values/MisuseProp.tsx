import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/solid2/Accent";

export function MisuseProp() {
	// @uf-expect TS2322 Base.prop:tone
	return <Accent text="Four" tone="quiet" />;
}
