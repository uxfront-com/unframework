import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Box from "./box";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-order",
  imports: [Box, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let log = this.log();
    <section
      aria-label="Order"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <form aria-label="Choices" (change)="record('form change')">
        <input
          type="checkbox"
          aria-label="A"
          #agreedField
          [checked]="this.agreed()"
          (change)="this.agreed.set(agreedField.checked); onAChange()"
        />
        <input
          type="checkbox"
          aria-label="B"
          (change)="record('b one'); void (once(changeOnce, $event) && record('b once'))"
        />
        <uf-box
          [label]="'C'"
          (press)="record('c own')"
          [ufListeners]="{ click: ($event) => onClick($event) }"
        />
      </form>
      <ol aria-label="Log">
        @for (entry of log; track index; let index = $index) {
          <li>{{ entry }}</li>
        }
      </ol>
    </section>
  `,
})
export default class Order {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly agreed = signal(false);
  protected readonly log = signal<string[]>([]);
  protected readonly changeOnce = new WeakSet<EventTarget>();

  protected record(line: string) {
    this.log.set([...this.log(), line]);
  }

  protected onAChange() {
    this.record(`a own ${this.agreed()}`);
  }

  protected onClick(event: PointerEvent) {
    event.preventDefault();
  }

  protected once(elements: WeakSet<EventTarget>, event: Event): boolean {
    const element = event.currentTarget;
    if (element === null || elements.has(element)) return false;
    elements.add(element);
    return true;
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
