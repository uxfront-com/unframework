import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import NameProvider from "./name-provider";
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

/** A template of `ForwardingWrapper`'s `default` slot, which takes no `let-` variable (ADR-0056). */
@Directive({ selector: "ng-template[ufForwardingWrapperDefault]" })
export class ForwardingWrapperDefault {
  static ngTemplateContextGuard(
    _directive: ForwardingWrapperDefault,
    _context: unknown,
  ): _context is Record<never, never> {
    return true;
  }
}

@Component({
  selector: "uf-forwarding-wrapper",
  imports: [NameProvider, NgTemplateOutlet, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let name = this.name();
    <section
      data-part="forwarding"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      @if (this.defaultTemplate()) {
        <uf-name-provider [name]="name">
          @if (this.defaultTemplate(); as template) {
            <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
          }
        </uf-name-provider>
      } @else {
        <uf-name-provider [name]="name" />
      }
    </section>
    <ng-content select="[ufForwardingWrapperDefault]" />
  `,
})
export default class ForwardingWrapper {
  readonly name = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly defaultTemplate = contentChild(ForwardingWrapperDefault, {
    read: TemplateRef,
  });
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
