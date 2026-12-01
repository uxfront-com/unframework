import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import type { Tone } from "./tone";
import { Component, ElementRef, inject, input, model, output, viewChild } from "@angular/core";

@Component({
  selector: "uf-base",
  imports: [ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let text = this.text();
    @let tone = this.tone();
    @let value = this.value();
    <button
      type="button"
      class="base own"
      [attr.data-tone]="'data-tone' in (this.ufAttributes() ?? {}) ? this.ufAttributes()?.['data-tone'] : tone"
      (click)="press()"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >{{ text }}: {{ value }}</button>
  `,
})
export default class Base {
  readonly text = input.required<string>();
  readonly tone = input<Tone, Tone | undefined>("plain", {
    transform: (value) => (value === undefined ? "plain" : value),
  });
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly value = model<string>("idle");
  readonly ufClick = output<number>();
  readonly ufElement = viewChild<ElementRef<HTMLButtonElement>>("ufElement");

  protected press() {
    this.value.set("pressed");
    this.ufClick.emit(42);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
