import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Names from "./names";
import Rows, { RowsRow } from "./rows";
import { Component, ElementRef, computed, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-page",
  imports: [Rows, Names, RowsRow, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let ordered = this.ordered();
    @let held = this.held();
    <section
      aria-label="Page"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-rows
        [rows]="[{ name: 'Apple' }, { name: 'Pear' }]"
        [ordered]="ordered"
        #fruits
        [ufAttributes]="{ id: 'fruits', 'aria-label': 'Fruits', 'data-testid': 'fruits' }"
      >
        <ng-template ufRowsRow let-row="row">
          <span>{{ row.name }}</span>
        </ng-template>
      </uf-rows>
      <uf-names
        [names]="['Ada', 'Grace']"
        [ordered]="ordered"
        #people
        [ufAttributes]="{ id: 'people', 'aria-label': 'People', 'data-testid': 'people' }"
      />
      <button type="button" (click)="onToggle()">Toggle</button>
      <button type="button" (click)="read()">Read refs</button>
      <output aria-label="Refs">{{ held }}</output>
    </section>
  `,
})
export default class Page {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  private readonly fruitsComponent = viewChild("fruits", { read: Rows });
  private readonly fruits = computed<ElementRef<HTMLOListElement | HTMLUListElement> | undefined>(
    () => this.fruitsComponent()?.ufElement(),
  );
  private readonly peopleComponent = viewChild("people", { read: Names });
  private readonly people = computed<ElementRef<HTMLOListElement | HTMLUListElement> | undefined>(
    () => this.peopleComponent()?.ufElement(),
  );
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly ordered = signal(true);
  protected readonly held = signal("");

  protected read() {
    this.held.set(
      `${this.fruits()?.nativeElement.localName}#${this.fruits()?.nativeElement.id}, ${this.people()?.nativeElement.localName}#${this.people()?.nativeElement.id}`,
    );
  }

  protected onToggle() {
    this.ordered.set(!this.ordered());
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
