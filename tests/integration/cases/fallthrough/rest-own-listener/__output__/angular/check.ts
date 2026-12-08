import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import CheckControl from "./check-control";
import {
  Component,
  ElementRef,
  computed,
  inject,
  input,
  model,
  output,
  viewChild,
} from "@angular/core";

@Component({
  selector: "uf-check",
  imports: [CheckControl, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let label = this.label();
    <label class="check" [class]="this.class()" [style]="this.style()" [ufScope]="this.host">
      <uf-check-control
        [(checked)]="this.checked"
        #ufElement
        [ufAttributes]="{ title: &quot;Check's own&quot;, ...this.ufAttributes() }"
        [ufListeners]="{ ...this.ufListeners(), change: ($event) => onChange($event) }"
      />
      <span>{{ label }}</span>
    </label>
  `,
})
export default class Check {
  readonly label = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly checked = model<boolean>(false);
  readonly toggled = output<void>();
  private readonly restComponent = viewChild("ufElement", { read: CheckControl });
  readonly ufElement = computed(() => this.restComponent()?.ufElement());

  protected onChange(event: Event) {
    this.toggled.emit();
    this.ufListeners()?.change?.(event);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
