import { Component } from "@angular/core";

import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/angular/primary";

@Component({
	selector: "uf-root-component-declarations-misuse-event",
	imports: [Primary],
	template: `
		<!-- @uf-expect TS2345 Base.event:click -->
		<uf-primary [text]="'One'" (ufClick)="track($event)" />
	`,
})
export default class MisuseEvent {
	protected track(count: string): void {
		void count;
	}
}
