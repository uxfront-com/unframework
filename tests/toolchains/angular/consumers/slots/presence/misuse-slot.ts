import { Component } from "@angular/core";

import Card, {
	CardDefault,
} from "../../../../../integration/cases/slots/presence/__output__/angular/card";

// `Card`'s default slot passes no props, so a `let-` variable on its template is an error.
@Component({
	selector: "uf-card-misuse-slot",
	imports: [Card, CardDefault],
	template: `
		<uf-card label="Full">
			<!-- @uf-expect TS2339 Card.slot:default -->
			<ng-template ufCardDefault let-props>{{ props }}</ng-template>
		</uf-card>
	`,
})
export default class MisuseSlot {}
