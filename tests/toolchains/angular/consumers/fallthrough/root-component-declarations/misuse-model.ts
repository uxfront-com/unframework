import { Component, signal } from "@angular/core";

import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/angular/primary";

@Component({
	selector: "uf-root-component-declarations-misuse-model",
	imports: [Primary],
	template: `
		<!-- @uf-expect TS2322 Base.model:value -->
		<uf-primary [text]="'One'" [(value)]="value" />
	`,
})
export default class MisuseModel {
	protected readonly value = signal(2);
}
