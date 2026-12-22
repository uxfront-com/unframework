import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { NumberText } from "./_unframework/NumberText";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { injectShowChildModel } from "./_unframework/injectShowChildModel";
import { injectShowModel } from "./_unframework/injectShowModel";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import Frame from "./frame";
import PhoneField from "./phone-field";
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
  selector: "uf-order",
  imports: [Frame, PhoneField, ScopeAttributes, Fallthrough, NumberText],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let note = this.note();
    @let remark = this.remark();
    @let gift = this.gift();
    @let size = this.size();
    @let phone = this.phone();
    <section
      aria-label="Order"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <div (input)="onInput()">
        <input
          type="text"
          aria-label="Note"
          #noteField
          [value]="this.note()"
          (input)="this.note.set(noteField.value); showModel(noteField, this.note)"
        />
      </div>
      <uf-frame (edited)="onEdited()">
        <input
          type="text"
          aria-label="Remark"
          #remarkField
          [value]="this.remark()"
          (input)="this.remark.set(remarkField.value); showModel(remarkField, this.remark)"
        />
      </uf-frame>
      <div (change)="onChange()">
        <input
          type="checkbox"
          aria-label="Gift"
          #giftField
          [checked]="this.gift()"
          (change)="this.gift.set(giftField.checked); showModel(giftField, this.gift)"
        />
      </div>
      <div (change)="onChange_1()">
        <select
          aria-label="Size"
          #sizeField
          (change)="this.size.set(sizeField.value); showModel(sizeField, this.size)"
        >
          <option
            value="small"
            [defaultSelected]="onServer && this.size() === 'small'" [selected]="this.size() === 'small'"
          >Small</option>
          <option
            value="large"
            [defaultSelected]="onServer && this.size() === 'large'" [selected]="this.size() === 'large'"
          >Large</option>
        </select>
      </div>
      <div (input)="onInput_1()">
        <input
          type="number"
          aria-label="Floor"
          #floorField
          [ufNumberText]="modelText(floorField, this.floor(), { number: true })"
          (input)="writeModelText(this.floor, floorField, { number: true }); showModel(floorField, this.floor, { number: true })"
        />
      </div>
      <div (input)="onInput_2()">
        <input
          type="text"
          aria-label="Tag"
          #tagField
          [value]="modelText(tagField, this.tag(), { trim: true })"
          (input)="writeModelText(this.tag, tagField, { trim: true }); showModel(tagField, this.tag, { trim: true })"
          (change)="tagField.value = tagField.value.trim()"
        />
      </div>
      <div (input)="onInput_3()">
        <uf-phone-field
          [(number)]="this.phone"
          #phoneChild
          (numberChange)="showChildModel(phoneChild, 'number', this.phone)"
        />
      </div>
      <output>[{{ note }}] [{{ remark }}] [{{ String(gift) }}] [{{ size }}] [{{ phone }}]</output>
    </section>
  `,
})
export default class Order {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly note = signal("");
  protected readonly remark = signal("");
  protected readonly gift = signal(false);
  protected readonly size = signal("small");
  protected readonly floor = signal<number | string>("");
  protected readonly tag = signal("");
  protected readonly phone = signal("");
  protected readonly onServer = isPlatformServer(inject(PLATFORM_ID));
  protected readonly String = String;
  protected readonly showModel = injectShowModel();
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;
  protected readonly showChildModel = injectShowChildModel();

  protected onInput() {
    this.note.set("");
  }

  protected onEdited() {
    this.remark.set("");
  }

  protected onChange() {
    this.gift.set(false);
  }

  protected onChange_1() {
    this.size.set("small");
  }

  protected onInput_1() {
    if (Number(this.floor()) > 10) {
      this.floor.set(10);
    }
  }

  protected onInput_2() {
    if (this.tag() === "none") {
      this.tag.set("");
    }
  }

  protected onInput_3() {
    this.phone.set("");
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
