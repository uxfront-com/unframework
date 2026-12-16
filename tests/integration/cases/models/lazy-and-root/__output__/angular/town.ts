import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { Component, ElementRef, inject, input, model, output, viewChild } from "@angular/core";

@Component({
  selector: "uf-town",
  imports: [ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    <label
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >Town<input
      type="text"
      #townField
      [value]="this.town()"
      (change)="this.town.set(townField.value); onChange()"
    /></label>
  `,
})
export default class Town {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly town = model<string>("");
  readonly heard = output<string>();
  readonly ufElement = viewChild<ElementRef<HTMLLabelElement>>("ufElement");

  protected onChange() {
    this.heard.emit(`town ${this.town()}`);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
