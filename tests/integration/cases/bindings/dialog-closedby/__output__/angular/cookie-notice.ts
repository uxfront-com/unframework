import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { Component, ElementRef, inject, input, viewChild } from "@angular/core";

export interface CookieNoticeProps {
  closedBy: "any" | "closerequest" | "none";
}

@Component({
  selector: "uf-cookie-notice",
  imports: [ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let closedBy = this.closedBy();
    <div
      class="cookie-notices"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <dialog open closedby="any" aria-label="Tip" style="position: static">
        <p>Press Escape or click outside to close this tip.</p>
      </dialog>
      <dialog open [attr.closedby]="closedBy" aria-label="Cookies" style="position: static">
        <p>We use cookies to remember your settings.</p>
      </dialog>
    </div>
  `,
})
export default class CookieNotice {
  readonly closedBy = input.required<"any" | "closerequest" | "none">();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLDivElement>>("ufElement");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
