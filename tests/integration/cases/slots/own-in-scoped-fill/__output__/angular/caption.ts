import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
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

/** What a template of `Caption`'s `default` slot reads: the slot's props. */
export type CaptionDefaultContext = { text: string };

/** A template of `Caption`'s `default` slot, its `let-` variables typed (ADR-0056). */
@Directive({ selector: "ng-template[ufCaptionDefault]" })
export class CaptionDefault {
  static ngTemplateContextGuard(
    _directive: CaptionDefault,
    _context: unknown,
  ): _context is CaptionDefaultContext & { $implicit: CaptionDefaultContext } {
    return true;
  }
}

/** What a template of `Caption`'s `hint` slot reads: the slot's props. */
export type CaptionHintContext = { text: string };

/** A template of `Caption`'s `hint` slot, its `let-` variables typed (ADR-0056). */
@Directive({ selector: "ng-template[ufCaptionHint]" })
export class CaptionHint {
  static ngTemplateContextGuard(
    _directive: CaptionHint,
    _context: unknown,
  ): _context is CaptionHintContext & { $implicit: CaptionHintContext } {
    return true;
  }
}

@Component({
  selector: "uf-caption",
  imports: [NgTemplateOutlet, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let text = this.text();
    <p
      class="caption"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <span
        class="caption-text"
      >@if (this.defaultTemplate(); as template) {<ng-container
        [ngTemplateOutlet]="template"
        [ngTemplateOutletInjector]="'outlet'"
        [ngTemplateOutletContext]="{ $implicit: { text: text }, text: text }"
      />}</span>&ngsp;<small>@if (this.hintTemplate(); as template) {<ng-container
        [ngTemplateOutlet]="template"
        [ngTemplateOutletInjector]="'outlet'"
        [ngTemplateOutletContext]="{ $implicit: { text: text }, text: text }"
      />}</small>
    </p>
    <ng-content select="[ufCaptionDefault]" />
    <ng-content select="[ufCaptionHint]" />
  `,
})
export default class Caption {
  readonly text = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly defaultTemplate = contentChild(CaptionDefault, { read: TemplateRef });
  protected readonly hintTemplate = contentChild(CaptionHint, { read: TemplateRef });
  readonly ufElement = viewChild<ElementRef<HTMLParagraphElement>>("ufElement");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
