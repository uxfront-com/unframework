import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Box from "./box";
import Check from "./check";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-form",
  imports: [Check, Box, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let log = this.log();
    <section
      aria-label="Form"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-check
        [label]="'Agree'"
        (toggled)="record('agree: toggled')"
        [ufAttributes]="{ title: 'Agree to the terms' }"
        [ufListeners]="{ change: ($event) => change('agree', $event) }"
      />
      <uf-box
        [label]="'Subscribe'"
        (toggled)="record('subscribe: toggled')"
        [ufAttributes]="{ title: 'Subscribe to the newsletter' }"
        [ufListeners]="{ change: ($event) => change('subscribe', $event) }"
      />
      <ol aria-label="Log">
        @for (entry of log; track index; let index = $index) {
          <li>{{ entry }}</li>
        }
      </ol>
    </section>
  `,
})
export default class Form {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly log = signal<string[]>([]);

  protected record(line: string) {
    this.log.set([...this.log(), line]);
  }

  protected change(name: string, event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    this.record(`${name}: change on ${target.localName} checked=${target.checked}`);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
