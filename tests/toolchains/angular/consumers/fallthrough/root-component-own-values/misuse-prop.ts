import { Component } from "@angular/core";

import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/angular/accent";

@Component({
	selector: "uf-root-component-own-values-misuse-prop",
	imports: [Accent],
	template: `
		<!-- @uf-expect TS2322 Base.prop:tone -->
		<uf-accent [text]="'Four'" [tone]="'quiet'" />
	`,
})
export default class MisuseProp {}
