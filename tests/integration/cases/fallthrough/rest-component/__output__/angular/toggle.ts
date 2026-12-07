import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import ControlBase from "./control-base";
import ShellBase from "./shell-base";
import { Component, ElementRef, computed, inject, input, viewChild } from "@angular/core";

@Component({
  selector: "uf-toggle",
  imports: [ShellBase, ControlBase, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let size = this.size();
    @let label = this.label();
    <uf-shell-base
      [class]="['toggle toggle-' + size, this.class()].join(' ')"
      [style]="this.style()"
      [ufScope]="this.host"
    >
      <uf-control-base
        [class]="'toggle-field'"
        #ufElement
        [ufAttributes]="this.ufAttributes()"
        [ufListeners]="this.ufListeners()"
      />
      <span>{{ label }}</span>
    </uf-shell-base>
  `,
})
export default class Toggle {
  readonly size = input.required<"sm" | "lg">();
  readonly label = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  private readonly restComponent = viewChild("ufElement", { read: ControlBase });
  readonly ufElement = computed(() => this.restComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
