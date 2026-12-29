import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { NgTemplateOutlet } from "@angular/common";
import {
  Component,
  Directive,
  ElementRef,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";

/** What a template of `Gauge`'s `reading` slot reads: the slot's props. */
export type GaugeReadingContext = {
  size: `${number}px`;
  path: `/users/${string}`;
  pair: [string, number];
  level: "low" | "high";
};

/** A template of `Gauge`'s `reading` slot, its `let-` variables typed (ADR-0056). */
@Directive({ selector: "ng-template[ufGaugeReading]" })
export class GaugeReading {
  static ngTemplateContextGuard(
    _directive: GaugeReading,
    _context: unknown,
  ): _context is GaugeReadingContext & { $implicit: GaugeReadingContext } {
    return true;
  }
}

/** What a template of `Gauge`'s `unit` slot reads: the slot's props. */
export type GaugeUnitContext = { size: `${number}px`; count: number };

/** A template of `Gauge`'s `unit` slot, its `let-` variables typed (ADR-0056). */
@Directive({ selector: "ng-template[ufGaugeUnit]" })
export class GaugeUnit {
  static ngTemplateContextGuard(
    _directive: GaugeUnit,
    _context: unknown,
  ): _context is GaugeUnitContext & { $implicit: GaugeUnitContext } {
    return true;
  }
}

@Component({
  selector: "uf-gauge",
  imports: [NgTemplateOutlet, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let width = this.width();
    @let user = this.user();
    @let doubled = this.doubled();
    <div
      class="gauge"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <p>
        @if (this.readingTemplate(); as template) {
          <ng-container
            [ngTemplateOutlet]="template"
            [ngTemplateOutletInjector]="'outlet'"
            [ngTemplateOutletContext]="{ $implicit: { size: width + 'px', path: '/users/' + user, pair: [user, width], level: width > 10 ? 'high' : 'low' }, size: width + 'px', path: '/users/' + user, pair: [user, width], level: width > 10 ? 'high' : 'low' }"
          />
        }
      </p>
      <p>
        @if (this.unitTemplate(); as template) {
          <ng-container
            [ngTemplateOutlet]="template"
            [ngTemplateOutletInjector]="'outlet'"
            [ngTemplateOutletContext]="{ $implicit: { size: width > 10 ? width + 'px' : '0px', count: doubled }, size: width > 10 ? width + 'px' : '0px', count: doubled }"
          />
        }
      </p>
      <button type="button" (click)="onGrow()">Grow</button>
    </div>
    <ng-content select="[ufGaugeReading]" />
    <ng-content select="[ufGaugeUnit]" />
  `,
})
export default class Gauge {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly readingTemplate = contentChild(GaugeReading, { read: TemplateRef });
  protected readonly unitTemplate = contentChild(GaugeUnit, { read: TemplateRef });
  readonly ufElement = viewChild<ElementRef<HTMLDivElement>>("ufElement");
  protected readonly width = signal(10);
  protected readonly user = signal("x");
  protected readonly doubled = computed(() => this.width() * 2);

  protected onGrow() {
    this.width.set(20);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
