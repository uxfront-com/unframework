import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Gauge, { GaugeReading, GaugeUnit } from "./gauge";
import { Component, ElementRef, inject, input, viewChild } from "@angular/core";

@Component({
  selector: "uf-panel",
  imports: [Gauge, GaugeReading, GaugeUnit, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    <section
      class="panel"
      aria-label="Panel"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-gauge>
        <ng-template
          ufGaugeReading
          let-size="size"
          let-path="path"
          let-pair="pair"
          let-level="level"
        >
          <a
            [attr.href]="path"
            [attr.data-level]="level"
          >{{ size }}&ngsp;{{ pair[0] }}&ngsp;{{ pair[1] }}</a>
        </ng-template>
        <ng-template ufGaugeUnit let-size="size" let-count="count">
          <b>{{ size }}&ngsp;{{ count }}</b>
        </ng-template>
      </uf-gauge>
    </section>
  `,
})
export default class Panel {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
