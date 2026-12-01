import { Component } from "@angular/core";

import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/angular/accent";

@Component({
	selector: "uf-root-component-own-values-misuse-event",
	imports: [Accent],
	template: `
		<!-- @uf-expect TS2345 Base.event:click -->
		<uf-accent [text]="'Four'" (ufClick)="track($event)" />
	`,
})
export default class MisuseEvent {
	protected track(count: string): void {
		void count;
	}
}
