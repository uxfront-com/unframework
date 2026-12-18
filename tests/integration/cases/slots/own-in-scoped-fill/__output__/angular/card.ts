import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Caption, { CaptionDefault, CaptionHint } from "./caption";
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

/** A template of `Card`'s `hint` slot, which takes no `let-` variable (ADR-0056). */
@Directive({ selector: "ng-template[ufCardHint]" })
export class CardHint {
  static ngTemplateContextGuard(
    _directive: CardHint,
    _context: unknown,
  ): _context is Record<never, never> {
    return true;
  }
}

@Component({
  selector: "uf-card",
  imports: [Caption, CaptionDefault, CaptionHint, NgTemplateOutlet, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let label = this.label();
    @let text = this.text() ?? this.ufPassed()?.text;
    <uf-caption
      [text]="text ? text.value : label"
      [class]="this.class()"
      [style]="this.style()"
      [ufAttributes]="this.ufAttributes()"
      [ufListeners]="this.ufListeners()"
      [ufScope]="this.host"
      #ufElement
    >
      <ng-template ufCaptionDefault let-text="text">
        <b>
          <ng-content>{{ text }}</ng-content>
        </b>
      </ng-template>
      <ng-template ufCaptionHint let-text="text">
        <i>
          @if (this.hintTemplate(); as template) {<ng-container
            [ngTemplateOutlet]="template"
            [ngTemplateOutletInjector]="'outlet'"
          />} @else {{{ text.toLowerCase() }}}
        </i>
      </ng-template>
    </uf-caption>
    <ng-content select="[ufCardHint]" />
  `,
})
export default class Card {
  readonly label = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly text = input<
    { value: ReturnType<Caption["text"]> } | undefined,
    ReturnType<Caption["text"]>
  >(undefined, { transform: (value) => ({ value }) });
  readonly ufPassed = input<{ text?: { value: ReturnType<Caption["text"]> } }>();
  protected readonly hintTemplate = contentChild(CardHint, { read: TemplateRef });
  private readonly rootComponent = viewChild("ufElement", { read: Caption });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
