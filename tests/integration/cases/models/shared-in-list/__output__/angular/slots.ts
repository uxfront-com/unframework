import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { NumberText } from "./_unframework/NumberText";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import MovedSlot, { MovedSlotDefault } from "./moved-slot";
import OneRowSlot, { OneRowSlotDefault } from "./one-row-slot";
import TwiceSlot, { TwiceSlotDefault } from "./twice-slot";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-slots",
  imports: [
    TwiceSlot,
    OneRowSlot,
    MovedSlot,
    TwiceSlotDefault,
    OneRowSlotDefault,
    MovedSlotDefault,
    ScopeAttributes,
    Fallthrough,
    NumberText,
  ],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let both = this.both();
    @let one = this.one();
    @let moved = this.moved();
    <section
      aria-label="Slots"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-twice-slot [label]="'Twice'">
        <ng-template ufTwiceSlotDefault>
          <input
            type="number"
            aria-label="Both"
            #bothField
            [ufNumberText]="modelText(bothField, this.both(), { number: true })"
            (input)="writeModelText(this.both, bothField, { number: true })"
          />
        </ng-template>
      </uf-twice-slot>
      <uf-one-row-slot [label]="'Row'">
        <ng-template ufOneRowSlotDefault>
          <input
            type="number"
            aria-label="One"
            #oneField
            [ufNumberText]="modelText(oneField, this.one(), { number: true })"
            (input)="writeModelText(this.one, oneField, { number: true })"
          />
        </ng-template>
      </uf-one-row-slot>
      <uf-moved-slot [label]="'Place'">
        <ng-template ufMovedSlotDefault>
          <input
            type="number"
            aria-label="Moved"
            #movedField
            [ufNumberText]="modelText(movedField, this.moved(), { number: true })"
            (input)="writeModelText(this.moved, movedField, { number: true })"
          />
        </ng-template>
      </uf-moved-slot>
      <output>[{{ both }}] [{{ one }}] [{{ moved }}]</output>
    </section>
  `,
})
export default class Slots {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly both = signal<number | string>(1);
  protected readonly one = signal<number | string>(1);
  protected readonly moved = signal<number | string>(1);
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
