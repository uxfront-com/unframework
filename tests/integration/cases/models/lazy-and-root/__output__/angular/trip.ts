import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { NumberText } from "./_unframework/NumberText";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { TextCaret } from "./_unframework/TextCaret";
import { injectShowModel } from "./_unframework/injectShowModel";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import Handle from "./handle";
import Nickname from "./nickname";
import Town from "./town";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-trip",
  imports: [Town, Nickname, Handle, ScopeAttributes, Fallthrough, TextCaret, NumberText],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let city = this.city();
    @let code = this.code();
    @let about = this.about();
    @let seats = this.seats();
    @let town = this.town();
    @let handle = this.handle();
    @let log = this.log();
    <section
      aria-label="Trip"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <label>City<input
        type="text"
        #cityField
        [value]="this.city()"
        (change)="this.city.set(cityField.value); onChange()"
      /></label>
      <label>Code<input
        type="text"
        #codeField
        [value]="this.code()"
        (change)="this.code.set(codeField.value); showModel(codeField, this.code); onChange_1()"
      /></label>
      <label>About<textarea
        #aboutField
        [value]="this.about()"
        (change)="this.about.set(aboutField.value); once(changeOnce, $event) && onChangeOnce(); onChange_2()"
      ></textarea></label>
      <label>Seats<input
        type="number"
        #seatsField
        [ufNumberText]="modelText(seatsField, this.seats(), { number: true })"
        (change)="writeModelText(this.seats, seatsField, { number: true }); onChange_3()"
      /></label>
      <uf-town [(town)]="this.town" (heard)="record($event)" />
      <uf-nickname (heard)="record($event)" [ufListeners]="{ input: () => record('consumer') }" />
      <uf-handle [(handle)]="this.handle" [ufListeners]="{ input: () => onInput() }" />
      <output>{{ city }}, {{ code }}, {{ about }}, {{ seats }}, {{ town }}, {{ handle }}</output>
      <ol aria-label="Log">
        @for (line of log; track index; let index = $index) {
          <li>{{ line }}</li>
        }
      </ol>
    </section>
  `,
})
export default class Trip {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly city = signal("");
  protected readonly code = signal("");
  protected readonly about = signal("");
  protected readonly seats = signal<number | string>(1);
  protected readonly town = signal("");
  protected readonly handle = signal("");
  protected readonly log = signal<string[]>([]);
  protected readonly changeOnce = new WeakSet<EventTarget>();
  protected readonly showModel = injectShowModel();
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;

  protected record(line: string) {
    this.log.set([...this.log(), line]);
  }

  protected onChange() {
    this.record(`city ${this.city()}`);
  }

  protected onChange_1() {
    this.code.set(this.code().toUpperCase());
  }

  protected onChangeOnce() {
    this.record(`first about ${this.about()}`);
  }

  protected onChange_2() {
    this.record(`about ${this.about()}`);
  }

  protected onChange_3() {
    this.record(`seats ${Number(this.seats()) + 1}`);
  }

  protected onInput() {
    this.record(`handle ${this.handle()}`);
  }

  protected once(elements: WeakSet<EventTarget>, event: Event): boolean {
    const element = event.currentTarget;
    if (element === null || elements.has(element)) return false;
    elements.add(element);
    return true;
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
