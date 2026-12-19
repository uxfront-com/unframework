import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Memo, { MemoTitle } from "./memo";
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

/** A template of `Titled`'s `default` slot, which takes no `let-` variable (ADR-0056). */
@Directive({ selector: "ng-template[ufTitledDefault]" })
export class TitledDefault {
  static ngTemplateContextGuard(
    _directive: TitledDefault,
    _context: unknown,
  ): _context is Record<never, never> {
    return true;
  }
}

@Component({
  selector: "uf-titled",
  imports: [Memo, MemoTitle, NgTemplateOutlet, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let label = this.label();
    <uf-memo
      [label]="label"
      [class]="this.class()"
      [style]="this.style()"
      [ufAttributes]="this.ufAttributes()"
      [ufListeners]="this.ufListeners()"
      [ufScope]="this.host"
      #ufElement
    >
      @if (this.defaultTemplate(); as template) {
        <ng-template ufMemoTitle>
          <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
        </ng-template>
      }
    </uf-memo>
    <ng-content select="[ufTitledDefault]" />
  `,
})
export default class Titled {
  readonly label = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly defaultTemplate = contentChild(TitledDefault, { read: TemplateRef });
  private readonly rootComponent = viewChild("ufElement", { read: Memo });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
