import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { TextCaret } from "./_unframework/TextCaret";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import Filters from "./filters";
import Pledge from "./pledge";
import Reminder from "./reminder";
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
  selector: "uf-membership",
  imports: [Pledge, Reminder, Filters, ScopeAttributes, Fallthrough, TextCaret],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let agree = this.agree();
    @let plan = this.plan();
    @let size = this.size();
    @let name = this.name();
    @let notes = this.notes();
    @let seats = this.seats();
    @let code = this.code();
    @let alerts = this.alerts();
    @let log = this.log();
    <section
      aria-label="Membership"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <label><input
        type="checkbox"
        #agreeField
        [checked]="this.agree()"
        (change)="this.agree.set(agreeField.checked); onChange()"
      />Agree</label>
      <label><input
        type="radio"
        name="plan"
        value="monthly"
        [checked]="this.plan() === 'monthly'"
        (change)="this.plan.set('monthly')"
      />Monthly</label>
      <label><input
        type="radio"
        name="plan"
        value="yearly"
        (change)="this.plan.set('yearly'); onPlanChange()"
        [checked]="this.plan() === 'yearly'"
      />Yearly</label>
      <label>Size<select
        #sizeField
        (change)="this.size.set(sizeField.value); onChange_1()"
      ><option
        value="s"
        [defaultSelected]="onServer && this.size() === 's'" [selected]="this.size() === 's'"
      >Small</option><option
        value="l"
        [defaultSelected]="onServer && this.size() === 'l'" [selected]="this.size() === 'l'"
      >Large</option></select></label>
      <label>Name<input
        type="text"
        #nameField
        [value]="this.name()"
        (input)="this.name.set(nameField.value); named($event)"
      /></label>
      <label>Notes<textarea
        #notesField
        [value]="this.notes()"
        (input)="this.notes.set(notesField.value); onInput()"
      ></textarea></label>
      <label>Seats<input
        type="text"
        #seatsField
        [value]="modelText(seatsField, this.seats(), { number: true })"
        (input)="writeModelText(this.seats, seatsField, { number: true }); onInput_1()"
      /></label>
      <label>Code<input
        type="text"
        #codeField
        [value]="modelText(codeField, this.code(), { trim: true })"
        (change)="codeField.value = codeField.value.trim()"
        (input)="writeModelText(this.code, codeField, { trim: true }); onInput_2()"
      /></label>
      <label><input
        type="checkbox"
        #alertsField
        [checked]="this.alerts()"
        (change)="this.alerts.set(alertsField.checked); onChange_2()"
      />Alerts</label>
      <uf-pledge (heard)="record($event)" [ufListeners]="{ change: () => record('consumer') }" />
      <uf-reminder (heard)="record($event)" [ufListeners]="{ change: () => record('reminded') }" />
      <uf-filters (heard)="record($event)" />
      <output>{{ String(agree) }}, {{ plan }}, {{ size }}, {{ name }}, {{ notes }}, {{ seats }}, {{ code }}, {{ String(alerts) }}</output>
      <ol aria-label="Log">
        @for (line of log; track index; let index = $index) {
          <li>{{ line }}</li>
        }
      </ol>
    </section>
  `,
})
export default class Membership {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly agree = signal(false);
  protected readonly plan = signal("monthly");
  protected readonly size = signal("s");
  protected readonly name = signal("");
  protected readonly notes = signal("");
  protected readonly seats = signal<number | string>(1);
  protected readonly code = signal("");
  protected readonly alerts = signal(false);
  protected readonly log = signal<string[]>([]);
  protected readonly onServer = isPlatformServer(inject(PLATFORM_ID));
  protected readonly String = String;
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;

  protected record(line: string) {
    this.log.set([...this.log(), line]);
  }

  protected named(event: Event) {
    const field = event.currentTarget as HTMLInputElement;
    this.record(`name ${this.name()} ${field.value}`);
  }

  protected onChange() {
    this.record(`agree ${this.agree()}`);
  }

  protected onPlanChange() {
    this.record(`plan ${this.plan()}`);
  }

  protected onChange_1() {
    this.record(`size ${this.size()}`);
  }

  protected onInput() {
    if (this.notes() === "") return;
    this.record(`notes ${this.notes()}`);
  }

  protected onInput_1() {
    this.record(`seats ${typeof this.seats()} ${this.seats()}`);
  }

  protected onInput_2() {
    this.record(`code [${this.code()}]`);
  }

  protected async onChange_2() {
    this.record(`alerts ${this.alerts()}`);
    await Promise.resolve();
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
