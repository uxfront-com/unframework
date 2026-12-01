import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Plain from "./plain";
import Rows, { RowsDefault } from "./rows";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-switcher",
  imports: [Rows, Plain, RowsDefault, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let wide = this.wide();
    <section
      aria-label="Switcher"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      @switch (wide ? "Rows" : "Plain") {
        @case ("Rows") {
          <uf-rows [items]="['one', 'two']">
            <ng-template ufRowsDefault>
              <em>fill</em>
            </ng-template>
          </uf-rows>
        } @case ("Plain") {
          <uf-plain [items]="['one', 'two']">
            <em>fill</em>
          </uf-plain>
        }
      }
      <button type="button" (click)="onSwitch()">Switch</button>
    </section>
  `,
})
export default class Switcher {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly wide = signal(false);

  protected onSwitch() {
    this.wide.set(!this.wide());
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
