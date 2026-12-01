import { Component, signal } from "@angular/core";

import Accent from "../../../../../integration/cases/fallthrough/root-component-own-values/__output__/angular/accent";

@Component({
	selector: "uf-root-component-own-values-consumer",
	imports: [Accent],
	template: `
		<uf-accent
			[text]="'Four'"
			[tone]="undefined"
			(pressed)="log.set('pressed')"
			(ufClick)="log.set(String($event))"
		/>
		<uf-accent [text]="'Five'" />
		<p>{{ log() }}</p>
	`,
})
export default class Consumer {
	protected readonly log = signal("");
	protected readonly String = String;
}
