import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import TripFilter from "./trip-filter";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-trips",
  imports: [TripFilter, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let heading = this.heading();
    @let stops = this.stops();
    @let dates = this.dates();
    <section
      [attr.aria-label]="'aria-label' in (this.ufAttributes() ?? {}) ? this.ufAttributes()?.['aria-label'] : heading"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-trip-filter [label]="heading + ' out'" />
      <uf-trip-filter [label]="heading + ' back'" />
      <uf-trip-filter [label]="'Bound'" [(stops)]="this.stops" [(dates)]="this.dates" />
      <output>Bound to day {{ dates.to }}, {{ stops.join(", ") }}</output>
      <button type="button" (click)="onRename()">Rename</button>
    </section>
  `,
})
export default class Trips {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly heading = signal("Trips");
  protected readonly stops = signal<string[]>(["Porto"]);
  protected readonly dates = signal<{ from: number; to: number }>({ from: 3, to: 5 });

  protected onRename() {
    this.heading.set("Journeys");
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
