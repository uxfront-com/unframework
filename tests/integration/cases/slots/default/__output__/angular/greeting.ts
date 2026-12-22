import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Panel from "./panel";
import { Component, ElementRef, computed, inject, input, viewChild } from "@angular/core";

@Component({
  selector: "uf-greeting",
  imports: [Panel, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'", "[attr.title]": "null" },
  preserveWhitespaces: false,
  template: `
    @let name = this.name();
    @let title = this.title() ?? this.ufPassed()?.title;
    <uf-panel
      [title]="title ? title.value : 'Welcome'"
      [class]="this.class()"
      [style]="this.style()"
      [ufAttributes]="this.ufAttributes()"
      [ufListeners]="this.ufListeners()"
      [ufScope]="this.host"
      #ufElement
    >
      <p>Hello, <strong>{{ name }}</strong>!</p>
      <p>Your children render in the panel.</p>
    </uf-panel>
  `,
})
export default class Greeting {
  readonly name = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly title = input<
    { value: ReturnType<Panel["title"]> } | undefined,
    ReturnType<Panel["title"]>
  >(undefined, { transform: (value) => ({ value }) });
  readonly ufPassed = input<{ title?: { value: ReturnType<Panel["title"]> } }>();
  private readonly rootComponent = viewChild("ufElement", { read: Panel });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}
