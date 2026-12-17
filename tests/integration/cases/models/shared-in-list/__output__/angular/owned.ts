import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { NumberText } from "./_unframework/NumberText";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { TextCaret } from "./_unframework/TextCaret";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import OneRowSlot, { OneRowSlotDefault } from "./one-row-slot";
import TwiceSlot, { TwiceSlotDefault } from "./twice-slot";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-owned",
  imports: [
    OneRowSlot,
    TwiceSlot,
    OneRowSlotDefault,
    TwiceSlotDefault,
    ScopeAttributes,
    Fallthrough,
    TextCaret,
    NumberText,
  ],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let one = this.one();
    @let both = this.both();
    @let story = this.story();
    @let held = this.held();
    <section
      aria-label="Owned"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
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
      <uf-twice-slot [label]="'Pages'">
        <ng-template ufTwiceSlotDefault>
          <textarea
            aria-label="Story"
            #storyField
            [value]="modelText(storyField, this.story(), { trim: true })"
            (input)="writeModelText(this.story, storyField, { trim: true })"
            (change)="storyField.value = storyField.value.trim()"
          ></textarea>
        </ng-template>
      </uf-twice-slot>
      <button type="button" (click)="onFocus()">Focus</button>
      <button type="button" (click)="check()">Check</button>
      <output>[{{ one }}] [{{ both }}] [{{ story }}] {{ held }}</output>
    </section>
  `,
})
export default class Owned {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  private readonly oneField = viewChild<ElementRef<HTMLInputElement>>("oneField");
  private readonly bothField = viewChild<ElementRef<HTMLInputElement>>("bothField");
  private readonly storyField = viewChild<ElementRef<HTMLTextAreaElement>>("storyField");
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly one = signal<number | string>(1);
  protected readonly both = signal<number | string>(1);
  protected readonly story = signal("");
  protected readonly held = signal("");
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;

  protected check() {
    this.held.set(
      [this.bothField()?.nativeElement.tagName, this.storyField()?.nativeElement.tagName].join(" "),
    );
  }

  protected onFocus() {
    this.oneField()?.nativeElement.focus();
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
