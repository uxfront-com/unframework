import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { NumberText } from "./_unframework/NumberText";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { TextCaret } from "./_unframework/TextCaret";
import { injectShowModel } from "./_unframework/injectShowModel";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import { isPlatformServer } from "@angular/common";
import {
  Component,
  ElementRef,
  Injector,
  type OnInit,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from "@angular/core";

/**
 * A checkbox group's array once a box is checked or unchecked, as Vue's `vModelCheckbox`
 * writes it (ADR-0054): a new array with the box's value added or removed.
 */
function toggle<T>(values: readonly T[], value: T, checked: boolean): T[] {
  const index = values.indexOf(value);
  if (checked) return index === -1 ? [...values, value] : [...values];
  return values.filter((_, at) => at !== index);
}

@Component({
  selector: "uf-booking",
  imports: [ScopeAttributes, Fallthrough, TextCaret, NumberText],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let note = this.note();
    @let voucher = this.voucher();
    @let comment = this.comment();
    @let code = this.code();
    @let seat = this.seat();
    @let extras = this.extras();
    <section
      aria-label="Booking"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <input
        type="text"
        aria-label="Note"
        #noteField
        [value]="this.note()"
        (input)="this.note.set(noteField.value); showModel(noteField, this.note)"
      />
      <input
        type="text"
        aria-label="Voucher"
        #voucherField
        [value]="this.voucher()"
        (input)="this.voucher.set(voucherField.value); showModel(voucherField, this.voucher); refuseVoucher()"
      />
      <textarea
        aria-label="Comment"
        #commentField
        [value]="this.comment()"
        (input)="this.comment.set(commentField.value); showModel(commentField, this.comment)"
      ></textarea>
      <input
        type="text"
        aria-label="Code"
        #codeField
        [value]="this.code()"
        (change)="this.code.set(codeField.value); showModel(codeField, this.code)"
      />
      <select
        aria-label="Seat"
        #seatField
        (change)="this.seat.set(seatField.value); showModel(seatField, this.seat)"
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
      <input
        type="checkbox"
        value="tea"
        aria-label="Tea"
        #extrasField
        [checked]="this.extras().includes('tea')"
        (change)="this.extras.set(toggle(this.extras(), 'tea', extrasField.checked)); showModel(extrasField, this.extras)"
      />
      <input
        type="checkbox"
        value="cake"
        aria-label="Cake"
        #extrasField_1
        [checked]="this.extras().includes('cake')"
        (change)="this.extras.set(toggle(this.extras(), 'cake', extrasField_1.checked)); showModel(extrasField_1, this.extras)"
      />
      <input
        type="number"
        aria-label="Floor"
        #floorField
        [ufNumberText]="modelText(floorField, this.floor(), { number: true })"
        (input)="writeModelText(this.floor, floorField, { number: true }); showModel(floorField, this.floor, { number: true })"
      />
      <input
        type="text"
        aria-label="Tag"
        #tagField
        [value]="modelText(tagField, this.tag(), { trim: true })"
        (input)="writeModelText(this.tag, tagField, { trim: true }); showModel(tagField, this.tag, { trim: true })"
        (change)="tagField.value = tagField.value.trim()"
      />
      <output>[{{ note }}] [{{ voucher }}] [{{ comment }}] [{{ code }}] [{{ seat }}] [{{ extras.join() }}]</output>
    </section>
  `,
})
export default class Booking implements OnInit {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  private readonly injector = inject(Injector);
  protected readonly note = signal("");
  protected readonly voucher = signal("");
  protected readonly comment = signal("");
  protected readonly code = signal("");
  protected readonly seat = signal("aisle");
  protected readonly extras = signal<string[]>(["tea"]);
  protected readonly floor = signal<number | string>("");
  protected readonly tag = signal("");
  protected readonly onServer = isPlatformServer(inject(PLATFORM_ID));
  protected readonly showModel = injectShowModel();
  protected readonly toggle = toggle;
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;

  ngOnInit(): void {
    const currentNote = computed(() => this.note());
    let lastNote = currentNote();
    effect(
      () => {
        const value = currentNote();
        if (Object.is(value, lastNote)) return;
        lastNote = value;
        untracked(() => {
          this.note.set("");
        });
      },
      { injector: this.injector },
    );

    const currentComment = computed(() => this.comment());
    let lastComment = currentComment();
    effect(
      () => {
        const value = currentComment();
        if (Object.is(value, lastComment)) return;
        lastComment = value;
        untracked(() => {
          this.comment.set("");
        });
      },
      { injector: this.injector },
    );

    const currentCode = computed(() => this.code());
    let lastCode = currentCode();
    effect(
      () => {
        const value = currentCode();
        if (Object.is(value, lastCode)) return;
        lastCode = value;
        untracked(() => {
          this.code.set("");
        });
      },
      { injector: this.injector },
    );

    const currentSeat = computed(() => this.seat());
    let lastSeat = currentSeat();
    effect(
      () => {
        const value = currentSeat();
        if (Object.is(value, lastSeat)) return;
        lastSeat = value;
        untracked(() => {
          this.seat.set("aisle");
        });
      },
      { injector: this.injector },
    );

    const currentExtras = computed(() => this.extras());
    let lastExtras = currentExtras();
    effect(
      () => {
        const value = currentExtras();
        if (Object.is(value, lastExtras)) return;
        lastExtras = value;
        untracked(() => {
          if (this.extras().length !== 1) {
            this.extras.set(["tea"]);
          }
        });
      },
      { injector: this.injector },
    );

    const currentFloor = computed(() => this.floor());
    let lastFloor = currentFloor();
    effect(
      () => {
        const value = currentFloor();
        if (Object.is(value, lastFloor)) return;
        lastFloor = value;
        untracked(() => {
          if (Number(this.floor()) > 10) {
            this.floor.set(10);
          }
        });
      },
      { injector: this.injector },
    );

    const currentTag = computed(() => this.tag());
    let lastTag = currentTag();
    effect(
      () => {
        const value = currentTag();
        if (Object.is(value, lastTag)) return;
        lastTag = value;
        untracked(() => {
          if (this.tag() === "none") {
            this.tag.set("");
          }
        });
      },
      { injector: this.injector },
    );
  }

  protected async refuseVoucher() {
    await Promise.resolve();
    this.voucher.set("");
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
