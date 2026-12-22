import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { NumberText } from "./_unframework/NumberText";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import LazyRoot from "./lazy-root";
import MaxRoot from "./max-root";
import MinRoot from "./min-root";
import SpreadRoot from "./spread-root";
import StepRoot from "./step-root";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-mixer",
  imports: [
    MaxRoot,
    LazyRoot,
    MinRoot,
    StepRoot,
    SpreadRoot,
    ScopeAttributes,
    Fallthrough,
    NumberText,
  ],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let top = this.top();
    @let low = this.low();
    @let fine = this.fine();
    @let bounds = this.bounds();
    @let level = this.level();
    @let cold = this.cold();
    @let half = this.half();
    <form
      aria-label="Mixer"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <input
        type="range"
        aria-label="Max after"
        #levelField
        [ufNumberText]="modelText(levelField, this.level(), { number: true })"
        (input)="writeModelText(this.level, levelField, { number: true })"
        [attr.max]="top"
      />
      <input
        type="range"
        aria-label="Max before"
        [attr.max]="top"
        #levelField_1
        [ufNumberText]="modelText(levelField_1, this.level(), { number: true })"
        (input)="writeModelText(this.level, levelField_1, { number: true })"
      />
      <input
        type="range"
        aria-label="Lazy after"
        #levelField_2
        [ufNumberText]="modelText(levelField_2, this.level(), { number: true })"
        (change)="writeModelText(this.level, levelField_2, { number: true })"
        [attr.max]="top"
      />
      <input
        type="range"
        aria-label="Lazy before"
        [attr.max]="top"
        #levelField_3
        [ufNumberText]="modelText(levelField_3, this.level(), { number: true })"
        (change)="writeModelText(this.level, levelField_3, { number: true })"
      />
      <input
        type="range"
        aria-label="Min after"
        #coldField
        [ufNumberText]="modelText(coldField, this.cold(), { number: true })"
        (input)="writeModelText(this.cold, coldField, { number: true })"
        [attr.min]="low"
      />
      <input
        type="range"
        aria-label="Min before"
        [attr.min]="low"
        #coldField_1
        [ufNumberText]="modelText(coldField_1, this.cold(), { number: true })"
        (input)="writeModelText(this.cold, coldField_1, { number: true })"
      />
      <input
        type="range"
        aria-label="Step after"
        #halfField
        [ufNumberText]="modelText(halfField, this.half(), { number: true })"
        (input)="writeModelText(this.half, halfField, { number: true })"
        [attr.step]="fine"
      />
      <input
        type="range"
        aria-label="Step before"
        [attr.step]="fine"
        #halfField_1
        [ufNumberText]="modelText(halfField_1, this.half(), { number: true })"
        (input)="writeModelText(this.half, halfField_1, { number: true })"
      />
      <input
        type="range"
        aria-label="Spread after"
        #levelField_4
        [ufNumberText]="modelText(levelField_4, this.level(), { number: true })"
        (input)="writeModelText(this.level, levelField_4, { number: true })"
        [attr.max]="bounds.max"
      />
      <uf-max-root />
      <uf-lazy-root />
      <uf-min-root />
      <uf-step-root />
      <uf-spread-root />
      <output>{{ level }}&ngsp;{{ cold }}&ngsp;{{ half }}</output>
    </form>
  `,
})
export default class Mixer {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLFormElement>>("ufElement");
  protected readonly top = signal(200);
  protected readonly low = signal(-50);
  protected readonly fine = signal(0.5);
  protected readonly bounds = signal<{ max: number }>({ max: 200 });
  protected readonly level = signal(150);
  protected readonly cold = signal(-20);
  protected readonly half = signal(2.5);
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
