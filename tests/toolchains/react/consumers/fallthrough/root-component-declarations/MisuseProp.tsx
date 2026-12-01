import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/react/Primary";

export function MisuseProp() {
	// @uf-expect TS2322 Base.prop:tone
	return <Primary text="One" tone="quiet" />;
}
