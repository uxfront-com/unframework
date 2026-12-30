import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Results, { ResultsEmpty } from "./results";
import { Component, ElementRef, inject, input, viewChild } from "@angular/core";

@Component({
  selector: "uf-search",
  imports: [Results, ResultsEmpty, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let filled = this.filled();
    @let searching = this.searching();
    <main
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      @if (filled) {
        <uf-results [searching]="searching" [emptyLabel]="'No rows'">
          <ng-template ufResultsEmpty>Add a row</ng-template>
        </uf-results>
      } @else {
        <uf-results [searching]="searching" [emptyLabel]="'No rows'" />
      }
    </main>
  `,
})
export default class Search {
  readonly filled = input.required<boolean>();
  readonly searching = input.required<boolean>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
