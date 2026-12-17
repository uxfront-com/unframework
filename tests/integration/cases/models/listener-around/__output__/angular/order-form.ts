import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { TextCaret } from "./_unframework/TextCaret";
import { injectShowModel } from "./_unframework/injectShowModel";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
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
  selector: "uf-order-form",
  imports: [ScopeAttributes, Fallthrough, TextCaret],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let plain = this.plain();
    @let trimmed = this.trimmed();
    @let number = this.number();
    @let notes = this.notes();
    @let lazy = this.lazy();
    @let size = this.size();
    @let agreed = this.agreed();
    @let log = this.log();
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
          aria-label="Plain"
          #plainField
          [value]="this.plain()"
          (input)="this.plain.set(plainField.value); showModel(plainField, this.plain)"
        />
      </div>
      <div (input)="onInput_1()">
        <input
          type="text"
          aria-label="Trimmed"
          #trimmedField
          [value]="modelText(trimmedField, this.trimmed(), { trim: true })"
          (input)="writeModelText(this.trimmed, trimmedField, { trim: true }); showModel(trimmedField, this.trimmed, { trim: true })"
          (change)="trimmedField.value = trimmedField.value.trim()"
        />
      </div>
      <div (input)="onInput_2()">
        <input
          type="text"
          aria-label="Number"
          #numberField
          [value]="modelText(numberField, this.number(), { number: true })"
          (input)="writeModelText(this.number, numberField, { number: true }); showModel(numberField, this.number, { number: true })"
        />
      </div>
      <div (input)="onInput_3()">
        <textarea
          aria-label="Notes"
          #notesField
          [value]="this.notes()"
          (input)="this.notes.set(notesField.value); showModel(notesField, this.notes)"
        ></textarea>
      </div>
      <div (change)="onChange()">
        <input
          type="text"
          aria-label="Lazy"
          #lazyField
          [value]="this.lazy()"
          (change)="this.lazy.set(lazyField.value); showModel(lazyField, this.lazy)"
        />
      </div>
      <div (change)="onChange_1()">
        <select
          aria-label="Size"
          #sizeField
          (change)="this.size.set(sizeField.value); showModel(sizeField, this.size)"
        >
          <option
            value="a"
            [defaultSelected]="onServer && this.size() === 'a'" [selected]="this.size() === 'a'"
          >a</option>
          <option
            value="b"
            [defaultSelected]="onServer && this.size() === 'b'" [selected]="this.size() === 'b'"
          >b</option>
        </select>
      </div>
      <div (change)="onChange_2()">
        <input
          type="checkbox"
          aria-label="Agreed"
          #agreedField
          [checked]="this.agreed()"
          (change)="this.agreed.set(agreedField.checked); showModel(agreedField, this.agreed)"
        />
      </div>
      <output>[{{ plain }}] [{{ trimmed }}] [{{ number }}] [{{ notes }}] [{{ lazy }}] [{{ size }}] [{{ agreed ? "yes" : "no" }}]</output>
      <ol aria-label="Log">
        @for (line of log; track index; let index = $index) {
          <li>{{ line }}</li>
        }
      </ol>
    </section>
  `,
})
export default class OrderForm {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly plain = signal("");
  protected readonly trimmed = signal("");
  protected readonly number = signal<string | number>("");
  protected readonly notes = signal("");
  protected readonly lazy = signal("");
  protected readonly size = signal("a");
  protected readonly agreed = signal(false);
  protected readonly log = signal<string[]>([]);
  protected readonly onServer = isPlatformServer(inject(PLATFORM_ID));
  protected readonly showModel = injectShowModel();
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;

  private record(line: string) {
    this.log.set([...this.log(), line]);
  }

  protected onInput() {
    this.record(`plain ${this.plain()}`);
    this.plain.set("");
  }

  protected onInput_1() {
    this.record(`trimmed ${this.trimmed()}`);
    this.trimmed.set("");
  }

  protected onInput_2() {
    this.record(`number ${this.number()}`);
    this.number.set("");
  }

  protected onInput_3() {
    this.record(`notes ${this.notes()}`);
    this.notes.set("");
  }

  protected onChange() {
    this.record(`lazy ${this.lazy()}`);
    this.lazy.set("");
  }

  protected onChange_1() {
    this.record(`size ${this.size()}`);
    this.size.set("a");
  }

  protected onChange_2() {
    this.record(`agreed ${this.agreed()}`);
    this.agreed.set(false);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
