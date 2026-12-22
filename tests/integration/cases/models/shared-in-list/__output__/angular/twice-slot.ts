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

/** A template of `TwiceSlot`'s `default` slot, which takes no `let-` variable (ADR-0056). */
@Directive({ selector: "ng-template[ufTwiceSlotDefault]" })
export class TwiceSlotDefault {
  static ngTemplateContextGuard(
    _directive: TwiceSlotDefault,
    _context: unknown,
  ): _context is Record<never, never> {
    return true;
  }
}

@Component({
  selector: "uf-twice-slot",
  imports: [NgTemplateOutlet, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let label = this.label();
    <div
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <div role="group" [attr.aria-label]="label + ' first'">
        @if (this.defaultTemplate(); as template) {
          <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
        }
      </div>
      <div role="group" [attr.aria-label]="label + ' second'">
        @if (this.defaultTemplate(); as template) {
          <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
        }
      </div>
    </div>
    <ng-content select="[ufTwiceSlotDefault]" />
  `,
})
export default class TwiceSlot {
  readonly label = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly defaultTemplate = contentChild(TwiceSlotDefault, { read: TemplateRef });
  readonly ufElement = viewChild<ElementRef<HTMLDivElement>>("ufElement");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
