import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Late from "./late";
import { Component, ElementRef, computed, inject, input, viewChild } from "@angular/core";

@Component({
  selector: "uf-late-root",
  imports: [Late, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let name = this.name();
    <uf-late
      [name]="name"
      [class]="this.class()"
      [style]="this.style()"
      [ufListeners]="this.ufListeners()"
      [link]="this.link()"
      [ufAttributes]="{ popover: 'auto', ...this.ufAttributes() }"
      [ufScope]="this.host"
      #ufElement
    />
  `,
})
export default class LateRoot {
  readonly name = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly link = input<ReturnType<Late["link"]> | undefined>();
  private readonly rootComponent = viewChild("ufElement", { read: Late });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
