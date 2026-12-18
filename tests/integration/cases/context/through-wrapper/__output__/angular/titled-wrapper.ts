import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import NameProvider, { NameProviderTitle } from "./name-provider";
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

/** A template of `TitledWrapper`'s `title` slot, which takes no `let-` variable (ADR-0056). */
@Directive({ selector: "ng-template[ufTitledWrapperTitle]" })
export class TitledWrapperTitle {
  static ngTemplateContextGuard(
    _directive: TitledWrapperTitle,
    _context: unknown,
  ): _context is Record<never, never> {
    return true;
  }
}

@Component({
  selector: "uf-titled-wrapper",
  imports: [NameProvider, NameProviderTitle, NgTemplateOutlet, ScopeAttributes],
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
      @if (this.titleTemplate(); as template) {
        <ng-template ufNameProviderTitle>
          <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
        </ng-template>
      }
    </uf-name-provider>
    <ng-content select="[ufTitledWrapperTitle]" />
  `,
})
export default class TitledWrapper {
  readonly name = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly titleTemplate = contentChild(TitledWrapperTitle, { read: TemplateRef });
  private readonly rootComponent = viewChild("ufElement", { read: NameProvider });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
