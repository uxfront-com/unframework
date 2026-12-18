import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import NameProvider from "./name-provider";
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
  imports: [NameProvider, NgTemplateOutlet, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let name = this.name();
    @if (this.defaultTemplate()) {
      <uf-name-provider
        [name]="name"
        [class]="this.class()"
        [style]="this.style()"
        [ufAttributes]="this.ufAttributes()"
        [ufListeners]="this.ufListeners()"
        [ufScope]="this.host"
        #ufElement
      >
        @if (this.defaultTemplate(); as template) {
          <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
        }
      </uf-name-provider>
    } @else {
      <uf-name-provider
        [name]="name"
        [class]="this.class()"
        [style]="this.style()"
        [ufAttributes]="this.ufAttributes()"
        [ufListeners]="this.ufListeners()"
        [ufScope]="this.host"
        #ufElement
      />
    }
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
  private readonly rootComponent = viewChild("ufElement", { read: NameProvider });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
