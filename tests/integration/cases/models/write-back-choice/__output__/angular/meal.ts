import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { injectShowChildModel } from "./_unframework/injectShowChildModel";
import { injectShowModel } from "./_unframework/injectShowModel";
import GuestField from "./guest-field";
import { isPlatformServer } from "@angular/common";
import {
  Component,
  ElementRef,
  PLATFORM_ID,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";

@Component({
  selector: "uf-meal",
  imports: [GuestField, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let guest = this.guest();
    @let terms = this.terms();
    @let dish = this.dish();
    @let seat = this.seat();
    <section
      aria-label="Meal"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-guest-field
        [(name)]="this.guest"
        #guestChild
        (nameChange)="showChildModel(guestChild, 'name', this.guest)"
        [ufListeners]="{ input: () => onInput() }"
      />
      <input
        type="checkbox"
        aria-label="Terms"
        #termsField
        [checked]="this.terms()"
        (change)="this.terms.set(termsField.checked); showModel(termsField, this.terms); onTermsChange()"
      />
      <input
        type="radio"
        name="dish"
        value="soup"
        aria-label="Soup"
        #dishField
        [checked]="this.dish() === 'soup'"
        (change)="this.dish.set('soup'); showModel(dishField, this.dish)"
      />
      <input
        type="radio"
        name="dish"
        value="salad"
        aria-label="Salad"
        #dishField_1
        [checked]="this.dish() === 'salad'"
        (change)="this.dish.set('salad'); showModel(dishField_1, this.dish); onSaladChange()"
      />
      <select
        aria-label="Seat"
        #seatField
        (change)="this.seat.set(seatField.value); showModel(seatField, this.seat); onSeatChange()"
      >
        <option
          value="aisle"
          [defaultSelected]="onServer && this.seat() === 'aisle'" [selected]="this.seat() === 'aisle'"
        >Aisle</option>
        <option
          value="window"
          [defaultSelected]="onServer && this.seat() === 'window'" [selected]="this.seat() === 'window'"
        >Window</option>
      </select>
      <output>[{{ guest }}] [{{ String(terms) }}] [{{ dish }}] [{{ seat }}]</output>
    </section>
  `,
})
export default class Meal {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly guest = signal("");
  protected readonly terms = signal(false);
  protected readonly dish = signal("soup");
  protected readonly seat = signal("aisle");
  protected readonly onServer = isPlatformServer(inject(PLATFORM_ID));
  protected readonly String = String;
  protected readonly showModel = injectShowModel();
  protected readonly showChildModel = injectShowChildModel();

  protected onInput() {
    this.guest.set("");
  }

  protected onTermsChange() {
    this.terms.set(false);
  }

  protected onSaladChange() {
    this.dish.set("soup");
  }

  protected onSeatChange() {
    this.seat.set("aisle");
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
