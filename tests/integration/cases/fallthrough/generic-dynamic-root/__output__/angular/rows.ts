import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import RowsBase, { RowsBaseRow } from "./rows-base";
import { NgTemplateOutlet } from "@angular/common";
import {
  Component,
  Directive,
  ElementRef,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  viewChild,
} from "@angular/core";

/** What a template of `Rows`'s `row` slot reads: the slot's props. */
export type RowsRowContext = { row: any };

/** A template of `Rows`'s `row` slot, its `let-` variables typed (ADR-0056). */
@Directive({ selector: "ng-template[ufRowsRow]" })
export class RowsRow {
  static ngTemplateContextGuard(
    _directive: RowsRow,
    _context: unknown,
  ): _context is RowsRowContext & { $implicit: RowsRowContext } {
    return true;
  }
}

@Component({
  selector: "uf-rows",
  imports: [RowsBase, RowsBaseRow, NgTemplateOutlet, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let rows = this.rows();
    @let ordered = this.ordered();
    <uf-rows-base
      [rows]="rows"
      [ordered]="ordered"
      [class]="['rows', this.class()].join(' ')"
      [style]="this.style()"
      [ufAttributes]="this.ufAttributes()"
      [ufListeners]="this.ufListeners()"
      [ufScope]="this.host"
      #ufElement
    >
      <ng-template ufRowsBaseRow let-row="row">
        @if (this.rowTemplate(); as template) {
          <ng-container
            [ngTemplateOutlet]="template"
            [ngTemplateOutletInjector]="'outlet'"
            [ngTemplateOutletContext]="{ $implicit: { row: row }, row: row }"
          />
        }
      </ng-template>
    </uf-rows-base>
    <ng-content select="[ufRowsRow]" />
  `,
})
export default class Rows<Row> {
  readonly rows = input.required<Row[]>();
  readonly ordered = input<boolean>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly rowTemplate = contentChild(RowsRow, { read: TemplateRef });
  private readonly rootComponent = viewChild("ufElement", { read: RowsBase });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
