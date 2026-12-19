import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Forward, { ForwardDefault } from "./forward";
import ObjectForward from "./object-forward";
import { Component, ElementRef, inject, input, viewChild } from "@angular/core";

@Component({
  selector: "uf-page",
  imports: [Forward, ObjectForward, ForwardDefault, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    <div
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-forward [ufAttributes]="{ id: 'forwarded', 'data-extra': 'yes' }">
        <ng-template ufForwardDefault>Run</ng-template>
      </uf-forward>
      <uf-object-forward
        [ufAttributes]="{ id: 'object', 'data-extra': 'yes' }"
      >Go</uf-object-forward>
      <uf-forward [ufAttributes]="{ id: 'empty', 'data-extra': 'yes' }" />
    </div>
  `,
})
export default class Page {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLDivElement>>("ufElement");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
