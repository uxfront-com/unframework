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

/** A template of `Memo`'s `title` slot, which takes no `let-` variable (ADR-0056). */
@Directive({ selector: "ng-template[ufMemoTitle]" })
export class MemoTitle {
  static ngTemplateContextGuard(
    _directive: MemoTitle,
    _context: unknown,
  ): _context is Record<never, never> {
    return true;
  }
}

/** A template of `Memo`'s `default` slot, which takes no `let-` variable (ADR-0056). */
@Directive({ selector: "ng-template[ufMemoDefault]" })
export class MemoDefault {
  static ngTemplateContextGuard(
    _directive: MemoDefault,
    _context: unknown,
  ): _context is Record<never, never> {
    return true;
  }
}

@Component({
  selector: "uf-memo",
  imports: [NgTemplateOutlet, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let label = this.label();
    <section
      class="memo"
      [attr.aria-label]="'aria-label' in (this.ufAttributes() ?? {}) ? this.ufAttributes()?.['aria-label'] : label"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      @if (this.titleTemplate()) {
        <header class="title">
          @if (this.titleTemplate(); as template) {
            <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
          }
        </header>
      }
      @if (this.defaultTemplate()) {
        <div class="body">
          @if (this.defaultTemplate(); as template) {
            <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
          }
        </div>
      } @else {
        <p>Empty memo</p>
      }
    </section>
    <ng-content select="[ufMemoTitle]" />
    <ng-content select="[ufMemoDefault]" />
  `,
})
export default class Memo {
  readonly label = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly titleTemplate = contentChild(MemoTitle, { read: TemplateRef });
  protected readonly defaultTemplate = contentChild(MemoDefault, { read: TemplateRef });
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
