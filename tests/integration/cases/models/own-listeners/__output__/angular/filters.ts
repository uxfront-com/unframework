import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import { Component, ElementRef, inject, input, output, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-filters",
  imports: [ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let muted = this.muted();
    @let query = this.query();
    @let alias = this.alias();
    <fieldset
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <legend>Filters</legend>
      <label><input
        type="checkbox"
        #mutedField
        [checked]="this.muted()"
        (change)="this.muted.set(mutedField.checked); onChange(); void (once(changeOnce, $event) && onChangeOnce())"
      />Muted</label>
      <label>Query<input
        type="text"
        (input)="this.query.set(queryField.value); once(inputOnce, $event) && onInputOnce(); onInput()"
        #queryField
        [value]="this.query()"
      /></label>
      <label>Alias<input
        type="text"
        #aliasField
        [value]="modelText(aliasField, this.alias(), { trim: true })"
        (change)="aliasField.value = aliasField.value.trim()"
        (input)="writeModelText(this.alias, aliasField, { trim: true }); void (once(inputOnce, $event) && onInputOnce_1())"
      /></label>
      <p>{{ String(muted) }}, {{ query }}, {{ alias }}</p>
    </fieldset>
  `,
})
export default class Filters {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly heard = output<string>();
  readonly ufElement = viewChild<ElementRef<HTMLFieldSetElement>>("ufElement");
  protected readonly muted = signal(false);
  protected readonly query = signal("");
  protected readonly alias = signal("");
  protected readonly changeOnce = new WeakSet<EventTarget>();
  protected readonly inputOnce = new WeakSet<EventTarget>();
  protected readonly String = String;
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;

  protected onChange() {
    this.heard.emit(`muted ${this.muted()}`);
  }

  protected onChangeOnce() {
    this.heard.emit(`first muted ${this.muted()}`);
  }

  protected onInputOnce() {
    this.heard.emit(`first query ${this.query()}`);
  }

  protected onInput() {
    this.heard.emit(`query ${this.query()}`);
  }

  protected onInputOnce_1() {
    this.heard.emit(`first alias ${this.alias()}`);
  }

  protected once(elements: WeakSet<EventTarget>, event: Event): boolean {
    const element = event.currentTarget;
    if (element === null || elements.has(element)) return false;
    elements.add(element);
    return true;
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
