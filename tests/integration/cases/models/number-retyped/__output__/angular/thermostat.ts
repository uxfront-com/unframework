import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { NumberText } from "./_unframework/NumberText";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import Offset from "./offset";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-thermostat",
  imports: [Offset, ScopeAttributes, Fallthrough, NumberText],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let temp = this.temp();
    @let step = this.step();
    @let limit = this.limit();
    @let offset = this.offset();
    @let edits = this.edits();
    <section
      aria-label="Thermostat"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <label>Temperature<input
        type="number"
        #tempField
        [ufNumberText]="modelText(tempField, this.temp(), { number: true })"
        (input)="writeModelText(this.temp, tempField, { number: true })"
      /></label>
      <label>Step<input
        type="number"
        #stepField
        [ufNumberText]="modelText(stepField, this.step(), { number: true })"
        (input)="writeModelText(this.step, stepField, { number: true }); onInput()"
      /></label>
      <label>Limit<input
        type="number"
        #limitField
        [ufNumberText]="modelText(limitField, this.limit(), { number: true })"
        (change)="writeModelText(this.limit, limitField, { number: true })"
        (input)="onInput_1()"
      /></label>
      <uf-offset [(offset)]="this.offset" />
      <output>[{{ temp }}] [{{ step }}] [{{ limit }}] [{{ offset }}] {{ typeof temp }}</output>
      <p>Edits: {{ edits }}</p>
      <button type="button" (click)="onTen()">Ten</button>
    </section>
  `,
})
export default class Thermostat {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly temp = signal<number | string>(1);
  protected readonly step = signal<number | string>(1);
  protected readonly limit = signal<number | string>(1);
  protected readonly offset = signal<number | string>(1);
  protected readonly edits = signal(0);
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;

  protected onInput() {
    this.edits.set(this.edits() + 1);
  }

  protected onInput_1() {
    this.edits.set(this.edits() + 1);
  }

  protected onTen() {
    this.temp.set(10);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
