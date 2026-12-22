import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Saver from "./saver";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-scheduler",
  imports: [Saver, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let log = this.log();
    <section
      aria-label="Scheduler"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-saver [label]="'Later'" (save)="onSave($event)" />
      <uf-saver [label]="'Soon'" (save)="onSave_1($event)" />
      <uf-saver [label]="'Native'" [ufListeners]="{ click: () => onClick() }" />
      <uf-saver [label]="'Plain'" (save)="onSave_2($event)" />
      <ol aria-label="Log">
        @for (entry of log; track index; let index = $index) {
          <li>{{ entry }}</li>
        }
      </ol>
    </section>
  `,
})
export default class Scheduler {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly log = signal<string[]>([]);

  private record(line: string) {
    this.log.set([...this.log(), line]);
  }

  protected onSave(label: string) {
    setTimeout(() => this.record(`timer ${label}`), 0);
  }

  protected onSave_1(label: string) {
    this.record(`now ${label}`);
    requestAnimationFrame(() => this.record(`frame ${label}`));
  }

  protected onClick() {
    setTimeout(() => this.record("timer click"), 0);
  }

  protected onSave_2(label: string) {
    this.record(`plain ${label}`);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
