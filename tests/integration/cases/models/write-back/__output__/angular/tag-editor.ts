import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { NumberText } from "./_unframework/NumberText";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { modelText } from "./_unframework/modelText";
import { showModelText } from "./_unframework/showModelText";
import { writeModelText } from "./_unframework/writeModelText";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-tag-editor",
  imports: [ScopeAttributes, Fallthrough, NumberText],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let alias = this.alias();
    @let seats = this.seats();
    @let label = this.label();
    @let code = this.code();
    @let limit = this.limit();
    @let owner = this.owner();
    @let edits = this.edits();
    <section
      aria-label="Tag editor"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <div>
        <label>Alias<input
          type="text"
          #aliasField
          [value]="modelText(aliasField, this.alias(), { trim: true })"
          (change)="aliasField.value = aliasField.value.trim()"
          (input)="writeModelText(this.alias, aliasField, { trim: true }); onInput(); showModelText(aliasField, this.alias(), { trim: true })"
        /></label>
      </div>
      <div>
        <label>Seats<input
          type="number"
          #seatsField
          [ufNumberText]="modelText(seatsField, this.seats(), { number: true })"
          (input)="writeModelText(this.seats, seatsField, { number: true }); onInput_1(); showModelText(seatsField, this.seats(), { number: true })"
        /></label>
      </div>
      <div>
        <label>Label<input
          type="text"
          #labelField
          [value]="this.label()"
          (input)="onInput_2()"
          (change)="this.label.set(labelField.value); onChange(); showModelText(labelField, this.label())"
        /></label>
      </div>
      <div>
        <label>Code<input
          type="text"
          #codeField
          [value]="this.code()"
          (change)="this.code.set(codeField.value); onChange_1(); showModelText(codeField, this.code())"
        /></label>
      </div>
      <div>
        <label>Limit<input
          type="number"
          #limitField
          [ufNumberText]="modelText(limitField, this.limit(), { number: true })"
          (change)="writeModelText(this.limit, limitField, { number: true }); onChange_2(); showModelText(limitField, this.limit(), { number: true })"
        /></label>
      </div>
      <div>
        <label>Owner<input
          type="text"
          #ownerField
          [value]="this.owner()"
          (change)="this.owner.set(ownerField.value)"
          (blur)="onBlur(); showModelText(ownerField, this.owner(), { left: true })"
        /></label>
      </div>
      <output>[{{ alias }}] [{{ seats }}] [{{ label }}] [{{ code }}] [{{ limit }}] [{{ owner }}]</output>
      <p>Edits: {{ edits }}</p>
    </section>
  `,
})
export default class TagEditor {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly alias = signal("");
  protected readonly seats = signal<number | string>("");
  protected readonly label = signal("");
  protected readonly code = signal("");
  protected readonly limit = signal(1);
  protected readonly owner = signal("");
  protected readonly edits = signal(0);
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;
  protected readonly showModelText = showModelText;

  protected onInput() {
    this.alias.set("");
  }

  protected onInput_1() {
    if (Number(this.seats()) > 10) this.seats.set(10);
  }

  protected onInput_2() {
    this.edits.set(this.edits() + 1);
  }

  protected onChange() {
    this.label.set("");
  }

  protected onChange_1() {
    this.code.set(this.code().toUpperCase());
  }

  protected onChange_2() {
    this.limit.set(Math.min(this.limit(), 10));
  }

  protected onBlur() {
    this.owner.set("");
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
