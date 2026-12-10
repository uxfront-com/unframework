import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { Component, ElementRef, inject, input } from "@angular/core";

@Component({
  selector: "uf-whisper",
  imports: [ScopeAttributes],
  host: { style: "display: contents" },
  preserveWhitespaces: false,
  template: `
    @let show = this.show();
    @if (show) {
      <p [ufScope]="this.host">Child on</p>
    }
  `,
})
export default class Whisper {
  readonly show = input.required<boolean>();
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
