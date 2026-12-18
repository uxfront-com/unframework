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
  signal,
  viewChild,
} from "@angular/core";

/** A template of `MovedSlot`'s `default` slot, which takes no `let-` variable (ADR-0056). */
@Directive({ selector: "ng-template[ufMovedSlotDefault]" })
export class MovedSlotDefault {
  static ngTemplateContextGuard(
    _directive: MovedSlotDefault,
    _context: unknown,
  ): _context is Record<never, never> {
    return true;
  }
}

@Component({
  selector: "uf-moved-slot",
  imports: [NgTemplateOutlet, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let label = this.label();
    @let moved = this.moved();
    <div
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      @if (!moved) {
        <div role="group" [attr.aria-label]="label + ' top'">
          @if (this.defaultTemplate(); as template) {
            <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
          }
        </div>
      }
      <button type="button" (click)="onClick()">Move {{ label }}</button>
      @if (moved) {
        <div role="group" [attr.aria-label]="label + ' bottom'">
          @if (this.defaultTemplate(); as template) {
            <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
          }
        </div>
      }
    </div>
    <ng-content select="[ufMovedSlotDefault]" />
  `,
})
export default class MovedSlot {
  readonly label = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly defaultTemplate = contentChild(MovedSlotDefault, { read: TemplateRef });
  readonly ufElement = viewChild<ElementRef<HTMLDivElement>>("ufElement");
  protected readonly moved = signal(false);

  protected onClick() {
    this.moved.set(!this.moved());
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
