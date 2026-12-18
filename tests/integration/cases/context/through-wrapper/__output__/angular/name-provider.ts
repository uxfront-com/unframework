import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { NgTemplateOutlet } from "@angular/common";
import {
  Component,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  viewChild,
} from "@angular/core";

export const NameKey = new InjectionToken<{ readonly value: string }>("uf.through-wrapper.name");

/** A ref as a descendant injects it (ADR-0054): its value through a getter, read as it changes. */
function refObject<T>(ref: () => T): { readonly value: T } {
  return {
    get value() {
      return ref();
    },
  };
}

/** A template of `NameProvider`'s `title` slot, which takes no `let-` variable (ADR-0056). */
@Directive({ selector: "ng-template[ufNameProviderTitle]" })
export class NameProviderTitle {
  static ngTemplateContextGuard(
    _directive: NameProviderTitle,
    _context: unknown,
  ): _context is Record<never, never> {
    return true;
  }
}

@Component({
  selector: "uf-name-provider",
  imports: [NgTemplateOutlet, ScopeAttributes, Fallthrough],
  providers: [{ provide: NameKey, useFactory: () => refObject(inject(NameProvider).value) }],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    <div
      data-part="provider"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      @if (this.titleTemplate(); as template) {
        <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
      }
      <ng-content />
    </div>
    <ng-content select="[ufNameProviderTitle]" />
  `,
})
export default class NameProvider {
  readonly name = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly titleTemplate = contentChild(NameProviderTitle, { read: TemplateRef });
  readonly ufElement = viewChild<ElementRef<HTMLDivElement>>("ufElement");
  readonly value = computed(() => this.name());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
