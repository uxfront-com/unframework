import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Memo, { MemoDefault } from "./memo";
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

/** A template of `Captioned`'s `caption` slot, which takes no `let-` variable (ADR-0056). */
@Directive({ selector: "ng-template[ufCaptionedCaption]" })
export class CaptionedCaption {
  static ngTemplateContextGuard(
    _directive: CaptionedCaption,
    _context: unknown,
  ): _context is Record<never, never> {
    return true;
  }
}

@Component({
  selector: "uf-captioned",
  imports: [Memo, MemoDefault, NgTemplateOutlet, ScopeAttributes],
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
      <ng-template ufMemoDefault>
        @if (this.captionTemplate(); as template) {
          <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletInjector]="'outlet'" />
        }
      </ng-template>
    </uf-memo>
    <ng-content select="[ufCaptionedCaption]" />
  `,
})
export default class Captioned {
  readonly label = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly captionTemplate = contentChild(CaptionedCaption, { read: TemplateRef });
  private readonly rootComponent = viewChild("ufElement", { read: Memo });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
