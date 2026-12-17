// Angular components written by hand, as an app's are, that use this target's output: the corpus
// and the probes bind every prop, so no source of theirs writes a plain attribute on a host. Each
// is served as `virtual:uf-angular/consumer/<Name>` (./corpus-plugin.ts), one import per line, as
// the ngtsc plugin reads them.
export const CONSUMERS: Readonly<Record<string, string>> = {
	PlainAttributes: `import PlainButton from "./PlainButton";
import PlainField from "./PlainField";
import PlainHeading from "./PlainHeading";
import PlainPanel from "./PlainPanel";
import { Component, input } from "@angular/core";

@Component({
  selector: "uf-plain-attributes",
  imports: [PlainButton, PlainField, PlainHeading, PlainPanel],
  host: { style: "display: contents" },
  template: \`
    <button type="button" popovertarget="filters">Open</button>
    <uf-plain-panel id="filters" title="Filters" />
    <uf-plain-heading id="heading" title="Heading" />
    <uf-plain-field title="Ada" />
    <uf-plain-button id="save" title="Save it" label="Save" />
    <uf-plain-panel [id]="id()" [title]="title()" />
  \`,
})
export default class PlainAttributes {
  readonly id = input("bound");
  readonly title = input("Bound");
}
`,
};
