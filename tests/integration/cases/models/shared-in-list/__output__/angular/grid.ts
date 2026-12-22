import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { NumberText } from "./_unframework/NumberText";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-grid",
  imports: [ScopeAttributes, Fallthrough, NumberText],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let size = this.size();
    @let rows = this.rows();
    <section
      aria-label="Grid"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      @for (row of rows; track row) {
        <p>
          @for (column of columns; track column) {
            <input
              type="number"
              [attr.aria-label]="'' + row + column"
              #sizeField
              [ufNumberText]="modelText(sizeField, this.size(), { number: true })"
              (input)="writeModelText(this.size, sizeField, { number: true })"
            />
          }
        </p>
      }
      <button type="button" (click)="onReverse()">Reverse</button>
      <button type="button" (click)="onDrop()">Drop</button>
      <button type="button" (click)="onRestore()">Restore</button>
      <output>[{{ size }}]</output>
    </section>
  `,
})
export default class Grid {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly size = signal<number | string>(1);
  protected readonly rows = signal(["a", "b"]);
  protected readonly columns = ["1", "2"];
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;

  protected onReverse() {
    this.rows.set([...this.rows()].reverse());
  }

  protected onDrop() {
    this.rows.set(["b"]);
  }

  protected onRestore() {
    this.rows.set(["a", "b"]);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
