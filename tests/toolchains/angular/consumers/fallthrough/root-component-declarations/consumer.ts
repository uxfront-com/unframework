import { Component, signal } from "@angular/core";

import Launch from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/angular/launch";
import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/angular/primary";

@Component({
	selector: "uf-root-component-declarations-consumer",
	imports: [Primary, Launch],
	template: `
		<uf-primary [text]="'One'" [tone]="'loud'" [(value)]="value" (ufClick)="got.set($event)" />
		<uf-launch [text]="'Two'" [tone]="'soft'" (ufClick)="got.set($event + 1)" />
		<p>{{ got() }}</p>
	`,
})
export default class Consumer {
	protected readonly value = signal("ready");
	protected readonly got = signal(0);
}
