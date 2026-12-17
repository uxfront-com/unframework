import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import { Component, ElementRef, inject, input, model, viewChild } from "@angular/core";

@Component({
  selector: "uf-handle",
  imports: [ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    <input
      type="text"
      aria-label="Handle"
      #handleField
      [value]="modelText(handleField, this.handle(), { trim: true })"
      (input)="writeModelText(this.handle, handleField, { trim: true })"
      (change)="handleField.value = handleField.value.trim()"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    />
  `,
})
export default class Handle {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly handle = model<string>("");
  readonly ufElement = viewChild<ElementRef<HTMLInputElement>>("ufElement");
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
