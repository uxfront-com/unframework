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

/** A template of `BoxedWrapper`'s `default` slot, which takes no `let-` variable (ADR-0056). */
@Directive({ selector: "ng-template[ufBoxedWrapperDefault]" })
export class BoxedWrapperDefault {
  static ngTemplateContextGuard(
    _directive: BoxedWrapperDefault,
    _context: unknown,
  ): _context is Record<never, never> {
    return true;
  }
}

@Component({
  selector: "uf-boxed-wrapper",
  imports: [NameProvider, NgTemplateOutlet, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let name = this.name();
    <uf-name-provider
      [name]="name"
      [class]="this.class()"
      [style]="this.style()"
      [ufAttributes]="this.ufAttributes()"
      [ufListeners]="this.ufListeners()"
      [ufScope]="this.host"
      #ufElement
    >
      <div data-part="box">
        @if (this.defaultTemplate(); as template) {
          <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
        }
      </div>
    </uf-name-provider>
    <ng-content select="[ufBoxedWrapperDefault]" />
  `,
})
export default class BoxedWrapper {
  readonly name = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly defaultTemplate = contentChild(BoxedWrapperDefault, { read: TemplateRef });
  private readonly rootComponent = viewChild("ufElement", { read: NameProvider });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
