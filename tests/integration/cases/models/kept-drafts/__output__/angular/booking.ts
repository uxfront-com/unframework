import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { TextCaret } from "./_unframework/TextCaret";
import { injectShowModel } from "./_unframework/injectShowModel";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import Alias from "./alias";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-booking",
  imports: [Alias, ScopeAttributes, Fallthrough, TextCaret],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let keys = this.keys();
    @let city = this.city();
    @let notes = this.notes();
    @let guest = this.guest();
    @let nights = this.nights();
    @let alias = this.alias();
    <form
      aria-label="Booking"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <label>City <input
        type="text"
        #cityField
        [value]="this.city()"
        (change)="this.city.set(cityField.value); showModel(cityField, this.city)"
        [attr.data-keys]="keys"
        (keyup)="onKeyup()"
      /></label>
      <label>Notes <textarea
        #notesField
        [value]="this.notes()"
        (change)="this.notes.set(notesField.value)"
        [attr.data-keys]="keys"
        (keyup)="onKeyup_1()"
      ></textarea></label>
      <label>Guest <input
        type="text"
        #guestField
        [value]="modelText(guestField, this.guest(), { trim: true })"
        (input)="writeModelText(this.guest, guestField, { trim: true })"
        (change)="guestField.value = guestField.value.trim()"
        [attr.data-keys]="keys"
        (keyup)="onKeyup_2()"
      /></label>
      <label>Nights <input
        type="text"
        #nightsField
        [value]="modelText(nightsField, this.nights(), { number: true })"
        (input)="writeModelText(this.nights, nightsField, { number: true })"
        [attr.data-keys]="keys"
        (keyup)="onKeyup_3()"
      /></label>
      <uf-alias
        [(value)]="this.alias"
        [ufAttributes]="{ 'aria-label': 'Alias', 'data-keys': keys }"
        [ufListeners]="{ keyup: () => onAliasKeyup() }"
      />
      <uf-alias
        [(value)]="this.team"
        [ufAttributes]="{ 'aria-label': 'Team', 'data-keys': keys }"
      />
      <button type="button" (click)="onSuggest()">Suggest</button>
      <output>[{{ city }}] [{{ notes }}] [{{ guest }}] [{{ nights }}] [{{ alias }}] {{ keys }}</output>
    </form>
  `,
})
export default class Booking {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLFormElement>>("ufElement");
  protected readonly keys = signal(0);
  protected readonly city = signal("");
  protected readonly notes = signal("");
  protected readonly guest = signal("");
  protected readonly nights = signal<number | string>(0);
  protected readonly alias = signal("");
  protected readonly team = signal("Core");
  protected readonly showModel = injectShowModel();
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;

  protected onKeyup() {
    this.keys.update((keys) => keys + 1);
  }

  protected onKeyup_1() {
    this.keys.update((keys) => keys + 1);
  }

  protected onKeyup_2() {
    this.keys.update((keys) => keys + 1);
  }

  protected onKeyup_3() {
    this.keys.update((keys) => keys + 1);
  }

  protected onAliasKeyup() {
    this.keys.update((keys) => keys + 1);
  }

  protected onSuggest() {
    this.city.set("Porto");
    this.alias.set("Ada");
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
