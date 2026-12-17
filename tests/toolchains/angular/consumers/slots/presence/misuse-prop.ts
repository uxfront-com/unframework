import { Component } from "@angular/core";

import Card from "../../../../../integration/cases/slots/presence/__output__/angular/card";

@Component({
	selector: "uf-card-misuse-prop",
	imports: [Card],
	template: `
		<!-- @uf-expect TS2322 Card.prop:label -->
		<uf-card [label]="false" />
	`,
})
export default class MisuseProp {}
