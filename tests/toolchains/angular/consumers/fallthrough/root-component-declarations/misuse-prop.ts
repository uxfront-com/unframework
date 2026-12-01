import { Component } from "@angular/core";

import Primary from "../../../../../integration/cases/fallthrough/root-component-declarations/__output__/angular/primary";

@Component({
	selector: "uf-root-component-declarations-misuse-prop",
	imports: [Primary],
	template: `
		<!-- @uf-expect TS2322 Base.prop:tone -->
		<uf-primary [text]="'One'" [tone]="'quiet'" />
	`,
})
export default class MisuseProp {}
