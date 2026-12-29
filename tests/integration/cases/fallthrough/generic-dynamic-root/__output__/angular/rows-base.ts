import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { NgTemplateOutlet } from "@angular/common";
import {
  Component,
  Directive,
  ElementRef,
  TemplateRef,
  contentChild,
  inject,
  input,
  viewChild,
} from "@angular/core";

/** What a template of `RowsBase`'s `row` slot reads: the slot's props. */
export type RowsBaseRowContext = { row: any };

/** A template of `RowsBase`'s `row` slot, its `let-` variables typed (ADR-0056). */
@Directive({ selector: "ng-template[ufRowsBaseRow]" })
export class RowsBaseRow {
  static ngTemplateContextGuard(
    _directive: RowsBaseRow,
    _context: unknown,
  ): _context is RowsBaseRowContext & { $implicit: RowsBaseRowContext } {
    return true;
  }
}

@Component({
  selector: "uf-rows-base",
  imports: [NgTemplateOutlet, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let rows = this.rows();
    @let ordered = this.ordered();
    @switch (ordered ? "ol" : "ul") {
      @case ("ol") {
        <ol
          class="rows-base"
          [class]="this.class()"
          [style]="this.style()"
          [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
          [ufScope]="this.host"
          #ufElement
        >
          @for (row of rows; track index; let index = $index) {
            <li>
              @if (this.rowTemplate(); as template) {
                <ng-container
                  [ngTemplateOutlet]="template"
                  [ngTemplateOutletInjector]="'outlet'"
                  [ngTemplateOutletContext]="{ $implicit: { row: row }, row: row }"
                />
              }
            </li>
          }
        </ol>
      } @case ("ul") {
        <ul
          class="rows-base"
          [class]="this.class()"
          [style]="this.style()"
          [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
          [ufScope]="this.host"
          #ufElement
        >
          @for (row of rows; track index; let index = $index) {
            <li>
              @if (this.rowTemplate(); as template) {
                <ng-container
                  [ngTemplateOutlet]="template"
                  [ngTemplateOutletInjector]="'outlet'"
                  [ngTemplateOutletContext]="{ $implicit: { row: row }, row: row }"
                />
              }
            </li>
          }
        </ul>
      }
    }
    <ng-content select="[ufRowsBaseRow]" />
  `,
})
export default class RowsBase<Row> {
  readonly rows = input.required<Row[]>();
  readonly ordered = input<boolean>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly rowTemplate = contentChild(RowsBaseRow, { read: TemplateRef });
  readonly ufElement = viewChild<ElementRef<HTMLOListElement | HTMLUListElement>>("ufElement");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
