import { Component } from "@angular/core";

import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/angular/accent";
import Wrap from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/angular/wrap";

@Component({
	selector: "uf-root-component-own-values-misuse-prop",
	imports: [Accent, Wrap],
	template: `
		<!-- @uf-expect TS2322 Base.prop:tone -->
		<uf-accent [text]="'Four'" [tone]="'quiet'" />
		<!-- @uf-expect TS2322 Base.prop:tone -->
		<uf-wrap [text]="'Six'" [tone]="'quiet'" />
	`,
})
export default class MisuseProp {}
