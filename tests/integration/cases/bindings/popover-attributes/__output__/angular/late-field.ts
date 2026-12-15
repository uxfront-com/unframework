import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import LateInput from "./late-input";
import { Component, ElementRef, computed, inject, input, viewChild } from "@angular/core";

@Component({
  selector: "uf-late-field",
  imports: [LateInput, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let hint = this.hint() ?? this.ufPassed()?.hint;
    <uf-late-input
      [hint]="hint ? hint.value : 'Late'"
      [class]="this.class()"
      [style]="this.style()"
      [ufListeners]="this.ufListeners()"
      [ufAttributes]="{ popovertarget: 'tips', ...this.ufAttributes() }"
      [ufScope]="this.host"
      #ufElement
    />
  `,
})
export default class LateField {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly hint = input<
    { value: ReturnType<LateInput["hint"]> } | undefined,
    ReturnType<LateInput["hint"]>
  >(undefined, { transform: (value) => ({ value }) });
  readonly ufPassed = input<{ hint?: { value: ReturnType<LateInput["hint"]> } }>();
  private readonly rootComponent = viewChild("ufElement", { read: LateInput });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
