import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Listing, { ListingEmpty } from "./listing";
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

/** A template of `Results`'s `empty` slot, which takes no `let-` variable (ADR-0056). */
@Directive({ selector: "ng-template[ufResultsEmpty]" })
export class ResultsEmpty {
  static ngTemplateContextGuard(
    _directive: ResultsEmpty,
    _context: unknown,
  ): _context is Record<never, never> {
    return true;
  }
}

@Component({
  selector: "uf-results",
  imports: [Listing, ListingEmpty, NgTemplateOutlet, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let searching = this.searching();
    @let emptyLabel = this.emptyLabel();
    <div
      class="results"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-listing [label]="'Else'">
        <ng-template ufListingEmpty>
          @if (searching) {
            <p>None</p>
          } @else {
            @if (this.emptyTemplate(); as template) {<ng-container
              [ngTemplateOutlet]="template"
              [ngTemplateOutletInjector]="'outlet'"
            />} @else {{{ emptyLabel }}}
          }
        </ng-template>
      </uf-listing>
      <uf-listing [label]="'Then'">
        <ng-template ufListingEmpty>
          @if (!searching) {
            @if (this.emptyTemplate(); as template) {<ng-container
              [ngTemplateOutlet]="template"
              [ngTemplateOutletInjector]="'outlet'"
            />} @else {{{ emptyLabel }}}
          } @else {
            <p>None</p>
          }
        </ng-template>
      </uf-listing>
      <uf-listing [label]="'And'">
        <ng-template ufListingEmpty>
          @if (!searching) {
            @if (this.emptyTemplate(); as template) {<ng-container
              [ngTemplateOutlet]="template"
              [ngTemplateOutletInjector]="'outlet'"
            />} @else {{{ emptyLabel }}}
          }
        </ng-template>
      </uf-listing>
      <uf-listing [label]="'Element'">
        <ng-template ufListingEmpty>
          @if (searching) {
            <p>None</p>
          } @else {
            <em>
              @if (this.emptyTemplate(); as template) {<ng-container
                [ngTemplateOutlet]="template"
                [ngTemplateOutletInjector]="'outlet'"
              />} @else {{{ emptyLabel }}}
            </em>
          }
        </ng-template>
      </uf-listing>
      <uf-listing [label]="'Nested'">
        <ng-template ufListingEmpty>
          @if (!searching) {
            @if (emptyLabel === "") {
              <p>Blank</p>
            } @else {
              @if (this.emptyTemplate(); as template) {<ng-container
                [ngTemplateOutlet]="template"
                [ngTemplateOutletInjector]="'outlet'"
              />} @else {{{ emptyLabel }}}
            }
          } @else {
            <p>None</p>
          }
        </ng-template>
      </uf-listing>
    </div>
    <ng-content select="[ufResultsEmpty]" />
  `,
})
export default class Results {
  readonly searching = input.required<boolean>();
  readonly emptyLabel = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly emptyTemplate = contentChild(ResultsEmpty, { read: TemplateRef });
  readonly ufElement = viewChild<ElementRef<HTMLDivElement>>("ufElement");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
