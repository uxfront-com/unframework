import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/solid/Accent";
import Wrap from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/solid/Wrap";

export function MisuseProp() {
	// @uf-expect TS2322 Base.prop:tone
	return <Accent text="Four" tone="quiet" />;
}

export function MisuseWrapProp() {
	// @uf-expect TS2322 Base.prop:tone
	return <Wrap text="Six" tone="quiet" />;
}
