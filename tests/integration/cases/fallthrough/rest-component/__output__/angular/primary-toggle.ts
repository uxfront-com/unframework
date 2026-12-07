import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Toggle from "./toggle";
import { Component, ElementRef, computed, inject, input, viewChild } from "@angular/core";

@Component({
  selector: "uf-primary-toggle",
  imports: [Toggle, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let label = this.label();
    @let size = this.size() ?? this.ufPassed()?.size;
    <uf-toggle
      [size]="size ? size.value : 'lg'"
      [label]="label"
      [class]="['primary', this.class()].join(' ')"
      [style]="this.style()"
      [ufAttributes]="this.ufAttributes()"
      [ufListeners]="this.ufListeners()"
      [ufScope]="this.host"
      #ufElement
    />
  `,
})
export default class PrimaryToggle {
  readonly label = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly size = input<
    { value: ReturnType<Toggle["size"]> } | undefined,
    ReturnType<Toggle["size"]>
  >(undefined, { transform: (value) => ({ value }) });
  readonly ufPassed = input<{ size?: { value: ReturnType<Toggle["size"]> } }>();
  private readonly rootComponent = viewChild("ufElement", { read: Toggle });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
