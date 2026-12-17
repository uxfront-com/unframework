import { Component } from "@angular/core";

import Card, {
	CardDefault,
	CardTitle,
} from "../../../../../integration/cases/slots/presence/__output__/angular/card";

// `Card` tests whether its default slot is filled, so a consumer passes it as a template, whose
// presence the card reads (ADR-0144).
@Component({
	selector: "uf-card-consumer",
	imports: [Card, CardDefault, CardTitle],
	template: `
		<uf-card label="Full">
			<ng-template ufCardTitle><h3>Weather</h3></ng-template>
			<ng-template ufCardDefault><p>Sunny, 21°</p></ng-template>
		</uf-card>
		<uf-card label="Bare" />
	`,
})
export default class Consumer {}
