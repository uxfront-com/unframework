import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { TextCaret } from "./_unframework/TextCaret";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-notes",
  imports: [ScopeAttributes, Fallthrough, TextCaret],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let title = this.title();
    @let place = this.place();
    @let count = this.count();
    @let story = this.story();
    <section
      aria-label="Notes"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      @for (row of rows; track row) {
        <p>
          <input
            [attr.aria-label]="'Title ' + row"
            #titleField
            [value]="modelText(titleField, this.title(), { trim: true })"
            (input)="writeModelText(this.title, titleField, { trim: true })"
            (change)="titleField.value = titleField.value.trim()"
          />
          <input
            [attr.aria-label]="'Place ' + row"
            #placeField
            [value]="this.place()"
            (change)="this.place.set(placeField.value)"
          />
          <input
            [attr.aria-label]="'Count ' + row"
            #countField
            [value]="modelText(countField, this.count(), { number: true })"
            (input)="writeModelText(this.count, countField, { number: true })"
          />
          <textarea
            [attr.aria-label]="'Story ' + row"
            #storyField
            [value]="modelText(storyField, this.story(), { trim: true })"
            (input)="writeModelText(this.story, storyField, { trim: true })"
            (change)="storyField.value = storyField.value.trim()"
          ></textarea>
        </p>
      }
      <output>[{{ title }}] [{{ place }}] [{{ count }}] [{{ story }}]</output>
    </section>
  `,
})
export default class Notes {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly title = signal("");
  protected readonly place = signal("Rome");
  protected readonly count = signal<number | string>(1);
  protected readonly story = signal("");
  protected readonly rows = ["a", "b"];
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
