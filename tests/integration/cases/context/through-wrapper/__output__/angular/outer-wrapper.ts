import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import NameWrapper, { NameWrapperDefault } from "./name-wrapper";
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

/** A template of `OuterWrapper`'s `default` slot, which takes no `let-` variable (ADR-0056). */
@Directive({ selector: "ng-template[ufOuterWrapperDefault]" })
export class OuterWrapperDefault {
  static ngTemplateContextGuard(
    _directive: OuterWrapperDefault,
    _context: unknown,
  ): _context is Record<never, never> {
    return true;
  }
}

@Component({
  selector: "uf-outer-wrapper",
  imports: [NameWrapper, NameWrapperDefault, NgTemplateOutlet, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let name = this.name();
    <uf-name-wrapper
      [name]="name"
      [class]="this.class()"
      [style]="this.style()"
      [ufAttributes]="this.ufAttributes()"
      [ufListeners]="this.ufListeners()"
      [ufScope]="this.host"
      #ufElement
    >
      <ng-template ufNameWrapperDefault>
        <div data-part="outer">
          @if (this.defaultTemplate(); as template) {
            <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
          }
        </div>
      </ng-template>
    </uf-name-wrapper>
    <ng-content select="[ufOuterWrapperDefault]" />
  `,
})
export default class OuterWrapper {
  readonly name = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly defaultTemplate = contentChild(OuterWrapperDefault, { read: TemplateRef });
  private readonly rootComponent = viewChild("ufElement", { read: NameWrapper });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
