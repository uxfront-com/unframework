import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Leaf from "./leaf";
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

/** A template of `Forward`'s `default` slot, which takes no `let-` variable (ADR-0056). */
@Directive({ selector: "ng-template[ufForwardDefault]" })
export class ForwardDefault {
  static ngTemplateContextGuard(
    _directive: ForwardDefault,
    _context: unknown,
  ): _context is Record<never, never> {
    return true;
  }
}

@Component({
  selector: "uf-forward",
  imports: [Leaf, NgTemplateOutlet, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @if (this.defaultTemplate()) {
      <uf-leaf
        [class]="['from-forward', this.class()].join(' ')"
        [style]="this.style()"
        [ufAttributes]="this.ufAttributes()"
        [ufListeners]="this.ufListeners()"
        [ufScope]="this.host"
        #ufElement
      >
        @if (this.defaultTemplate(); as template) {
          <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
        }
      </uf-leaf>
    } @else {
      <uf-leaf
        [class]="['from-forward', this.class()].join(' ')"
        [style]="this.style()"
        [ufAttributes]="this.ufAttributes()"
        [ufListeners]="this.ufListeners()"
        [ufScope]="this.host"
        #ufElement
      />
    }
    <ng-content select="[ufForwardDefault]" />
  `,
})
export default class Forward {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly defaultTemplate = contentChild(ForwardDefault, { read: TemplateRef });
  private readonly rootComponent = viewChild("ufElement", { read: Leaf });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
