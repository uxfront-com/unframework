import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { Component, ElementRef, inject, input, model, viewChild } from "@angular/core";

@Component({
  selector: "uf-trip-filter",
  imports: [ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let label = this.label();
    @let stops = this.stops();
    @let dates = this.dates();
    <fieldset
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <legend>{{ label }}</legend>
      <p>{{ label }}: days {{ dates.from }} to {{ dates.to }}, {{ stops.join(", ") || "direct" }}</p>
      <button type="button" (click)="extend()">Extend {{ label }}</button>
    </fieldset>
  `,
})
export default class TripFilter {
  readonly label = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly stops = model<string[]>([]);
  readonly dates = model<{ from: number; to: number }>({ from: 1, to: 7 });
  readonly ufElement = viewChild<ElementRef<HTMLFieldSetElement>>("ufElement");

  protected extend() {
    this.stops.set([...this.stops(), `Stop ${this.stops().length + 1}`]);
    this.dates.set({ from: this.dates().from, to: this.dates().to + 1 });
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
